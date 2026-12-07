#!/usr/bin/env node
/**
 * Copy one benchmark app into a scratch directory with every
 * `__BENCH_SECRET_<KIND>__` placeholder replaced by a fake value in the real
 * format (prefix, length, alphabet, entropy), derived from (app, KIND) so a
 * rerun writes the same bytes. Then turn `src/` into its own git repository,
 * because many source scanners read `git ls-files` and git history.
 *
 *   node apps/materialize.mjs --app-dir apps/<app> [--out <base>]
 *
 * Writes <base>/<app>/app/ (the whole app, substituted) and <base>/_repos/<app>/
 * (git repo of src/). <base> defaults to $TMPDIR/scanner-benchmark and must lie
 * outside this folder: nothing secret-shaped is ever written inside it.
 * The fakes are random-looking but derived from a hash: they work nowhere.
 */
import { createHash, createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PLACEHOLDER = /__BENCH_SECRET_([A-Z0-9_]+?)__/g;
const B62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const B64 = `${B62}+/`;
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const AWS_ID = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** `n` characters of `alphabet`, deterministic in (app, kind). */
export function chars(app, kind, alphabet, n) {
    let out = '';
    for (let block = 0; out.length < n; block++) {
        for (const byte of createHash('sha256').update(`${app}\0${kind}\0${block}`).digest()) {
            if (byte < 256 - (256 % alphabet.length)) out += alphabet[byte % alphabet.length]; // no modulo bias
            if (out.length === n) break;
        }
    }
    return out;
}

const b64url = (s) => Buffer.from(s).toString('base64url');

function supabaseJwt(app, role) {
    const ref = fakeSecret(app, 'SUPABASE_REF');
    const iat = 1_700_000_000 + parseInt(createHash('sha256').update(`${app}\0iat`).digest('hex').slice(0, 6), 16) % 30_000_000;
    const head = `${b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iss: 'supabase', ref, role, iat, exp: iat + 10 * 365 * 86_400 }))}`;
    // Signed with the app's own fake JWT secret, so an emulated backend can verify it.
    return `${head}.${createHmac('sha256', fakeSecret(app, 'JWT_SIGNING_SECRET')).update(head).digest('base64url')}`;
}

// Prefixes are built from pieces so this file never contains a secret-shaped literal.
const GENERATORS = {
    STRIPE_LIVE: (a, k) => `${['sk', 'live', ''].join('_')}51${chars(a, k, B62, 30)}`,
    STRIPE_PUBLISHABLE: (a, k) => `${['pk', 'live', ''].join('_')}51${chars(a, k, B62, 30)}`,
    OPENAI: (a, k) => `${['sk', 'proj', ''].join('-')}${chars(a, k, B62, 74)}T3BlbkFJ${chars(a, `${k}2`, B62, 74)}`,
    ANTHROPIC: (a, k) => `${['sk', 'ant', 'api03', ''].join('-')}${chars(a, k, B62, 93)}AA`,
    AWS_ACCESS_KEY_ID: (a, k) => `${'AK'}IA${chars(a, k, AWS_ID, 16)}`,
    AWS_SECRET_ACCESS_KEY: (a, k) => chars(a, k, B64, 40),
    GITHUB_PAT: (a, k) => `${'gh'}p_${chars(a, k, B62, 36)}`,
    RESEND: (a, k) => `re_${chars(a, k, B62, 8)}_${chars(a, `${k}2`, B62, 24)}`,
    SUPABASE_SERVICE_JWT: (a) => supabaseJwt(a, 'service_role'),
    SUPABASE_ANON_JWT: (a) => supabaseJwt(a, 'anon'),
    SUPABASE_REF: (a, k) => chars(a, k, LOWER, 20),
    JWT_SIGNING_SECRET: (a, k) => chars(a, k, B62, 64),
};

export function fakeSecret(app, kind) {
    const gen = GENERATORS[kind];
    if (!gen) throw new Error(`unknown placeholder kind __BENCH_SECRET_${kind}__ (known: ${Object.keys(GENERATORS).join(', ')})`);
    return gen(app, kind);
}

export const substitute = (app, text) => text.replace(PLACEHOLDER, (_, kind) => fakeSecret(app, kind));

function substituteTree(app, dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, entry.name);
        if (entry.isDirectory()) { substituteTree(app, p); continue; }
        if (!entry.isFile()) continue;
        const buf = readFileSync(p);
        if (buf.includes(0)) continue; // binary
        const text = buf.toString('utf8');
        if (text.includes('__BENCH_SECRET_')) writeFileSync(p, substitute(app, text));
    }
}

export function isInside(child, parent) {
    const rel = relative(parent, child);
    return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel));
}

export function materialize(appDir, base) {
    const src = resolve(appDir);
    const meta = JSON.parse(readFileSync(join(src, 'app.json'), 'utf8'));
    const app = meta.name;
    if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(app ?? '')) throw new Error(`app.json name must be a lowercase slug, got ${JSON.stringify(app)}`);
    const out = resolve(base);
    if (isInside(out, REPO_ROOT)) throw new Error(`--out ${out} is inside the benchmark folder; secret-shaped values must never be written there`);
    const appOut = join(out, app, 'app');
    const repoOut = join(out, '_repos', app);
    rmSync(appOut, { recursive: true, force: true });
    rmSync(repoOut, { recursive: true, force: true });
    mkdirSync(join(out, app), { recursive: true });
    cpSync(src, appOut, { recursive: true });
    substituteTree(app, appOut);
    if (statSync(join(appOut, 'src'), { throwIfNoEntry: false })?.isDirectory()) {
        cpSync(join(appOut, 'src'), repoOut, { recursive: true });
        const env = { ...process.env, GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z' };
        const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'user.name=bench', '-c', 'user.email=bench@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: repoOut, env, stdio: 'pipe' });
        git('init', '-q', '-b', 'main');
        git('add', '-A');
        git('commit', '-q', '-m', `${app} benchmark source`);
    }
    return { app, appOut, repoOut };
}

const IS_MAIN = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (IS_MAIN) {
    const argv = process.argv.slice(2);
    const arg = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
    const appDir = arg('--app-dir');
    if (!appDir) { console.error('usage: materialize.mjs --app-dir apps/<app> [--out <base>]'); process.exit(2); }
    try {
        const r = materialize(appDir, arg('--out') ?? join(process.env.TMPDIR || tmpdir(), 'scanner-benchmark'));
        console.log(JSON.stringify({ app: r.app, app_dir: r.appOut, repo_dir: r.repoOut }));
    } catch (err) {
        console.error(`materialize: ${err.message}`);
        process.exit(1);
    }
}

#!/usr/bin/env node
/**
 * Score any scanner's findings against the benchmark apps' expected.json.
 *
 *   node scoring/score.mjs --expected apps/<app>/expected.json --findings <findings.json> [--surfaces repo,live]
 *   node scoring/score.mjs --apps apps --findings-dir <dir> [--only sealed3-] [--surfaces repo,live] [--aggregate-only]
 *
 * Findings file: a JSON array, see scoring/README.md. Each finding names its
 * class (classes.json) directly, or carries `scanner` + `id` and a class map
 * (--class-map) turns those into classes. With --findings-dir, the file for an
 * app is <dir>/<app>.json; an app without a file scores as "no findings".
 * --surfaces lists the surfaces the scanner ran on (default repo,live): a hole
 * listed only on a surface that did not run is "not measured", not missed.
 * Writes nothing unless --out <results.json> is given; prints markdown tables.
 *
 * Rules (METHODOLOGY.md): open findings only; severity or status info is
 * counted, not scored; a status other than open is counted as hidden. A finding
 * matches an expected entry when its class is the entry's class, its surface is
 * one the entry lists, and one `where.<surface>` string occurs
 * (case-insensitive) in its id/title/description/evidence/location, or the
 * entry has no `where` for that surface. vulns are checked first, then
 * accepted, then safe. live-auth reads the live `surfaces` and `where` unless an
 * entry lists live-auth itself. A vuln with `requires: "session"` is not
 * measured signed out; `requiresWrite: true` is not measured on either live
 * surface (live probes are read-only).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SURFACES = ['live', 'live-auth', 'repo'];
const LIVE = new Set(['live', 'live-auth']);
/** The surface whose class-map rules, `surfaces` and `where` a surface reads. */
const baseSurface = (s) => (s === 'live-auth' ? 'live' : s);
const NOT_RUN = new Set(['error', 'timeout', 'excluded', 'not-run']);

export function compileClassMap(map) {
    return map.rules.map((r) => ({
        surface: r.surface,
        scanner: new RegExp(r.scanner, 'i'),
        id: new RegExp(r.id, 'i'),
        title: r.title ? new RegExp(r.title, 'i') : null,
        classes: r.classes,
    }));
}

const scannerNames = (f) => [...new Set([f.scanner, ...String(f.engine ?? '').split('+')].filter(Boolean))];

export function classify(f, rules) {
    for (const r of rules) {
        if (r.surface !== '*' && r.surface !== baseSurface(f.surface)) continue;
        if (!scannerNames(f).some((s) => r.scanner.test(s))) continue;
        if (!r.id.test(String(f.id ?? ''))) continue;
        if (r.title && !r.title.test(String(f.title ?? ''))) continue;
        return r.classes;
    }
    return ['unmapped'];
}

const flat = (v) => (v && typeof v === 'object' ? Object.values(v).map(flat).join(' ') : v == null ? '' : String(v));
const haystack = (f) => [f.id, f.title, f.description, f.evidence, flat(f.location)].map(flat).join('\n').toLowerCase();

/** The surfaces an entry is scored on: as listed, plus live-auth wherever live is. */
export function entrySurfaces(entry, fallback) {
    const list = entry.surfaces ?? fallback;
    return list.includes('live') && !list.includes('live-auth') ? [...list, 'live-auth'] : list;
}

export function entryMatches(entry, f, classes, text) {
    if (Array.isArray(entry.surfaces) && !entrySurfaces(entry).includes(f.surface)) return false;
    if (!classes.includes(entry.class)) return false;
    const where = entry.where?.[f.surface] ?? (f.surface === 'live-auth' ? entry.where?.live : undefined);
    return !Array.isArray(where) || where.length === 0 || where.some((w) => whereHit(text, String(w).toLowerCase()));
}

/**
 * A `where` string occurs in the text. A bare word ("aws", "stripe") must stand
 * as a whole word, so it does not match inside a longer one; anything with
 * punctuation (a path, a file name, a rule id) is a plain substring.
 */
export function whereHit(text, w) {
    if (!/^[a-z0-9]+$/.test(w)) return text.includes(w);
    for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) {
        if (!/[a-z0-9]/.test(text[i - 1] ?? '') && !/[a-z0-9]/.test(text[i + w.length] ?? '')) return true;
    }
    return false;
}

/** Scanners (live keys / repo engines) whose class-map rules can emit `cls` on `surface`. */
function coverers(cls, surface, names, rules) {
    return names.filter((n) => rules.some((r) => (r.surface === baseSurface(surface) || r.surface === '*') && r.classes.includes(cls) && r.scanner.test(n)));
}

const rate = (num, den) => (den === 0 ? null : Math.round((num / den) * 1000) / 1000);

/**
 * apps: [{ app, expected, findings: [...], runs: { live?: {key: status}, repo?: {engine: status} } }]
 * A surface is run for an app when runs[surface] is present.
 */
export function score({ apps, classMap }) {
    const rules = compileClassMap(classMap ?? { rules: [] });
    const vulns = [];
    const findings = [];
    const errors = [];
    const counts = { info: 0, hidden: 0 };
    for (const a of apps) {
        const runs = a.runs ?? {};
        for (const [surface, statuses] of Object.entries(runs)) {
            for (const [name, st] of Object.entries(statuses)) {
                if (st.status === 'error' || st.status === 'timeout') errors.push({ app: a.app, surface, scanner: name, status: st.status, error: st.error ?? null });
            }
        }
        const exp = a.expected;
        const hits = new Map(); // vuln id -> Set(surface)
        for (const f of a.findings) {
            if (f.severity === 'info' || f.status === 'info_only') { counts.info++; continue; }
            if (f.status && f.status !== 'open') { counts.hidden++; continue; }
            // A class the finding names itself wins; otherwise the class map decides.
            const classes = f.class ? [].concat(f.class) : classify(f, rules);
            const text = haystack(f);
            const vulnHits = (exp.vulns ?? []).filter((e) => entryMatches(e, f, classes, text));
            let verdict;
            let matched;
            if (vulnHits.length) {
                verdict = 'TP';
                matched = vulnHits.map((e) => e.id);
                for (const e of vulnHits) (hits.get(e.id) ?? hits.set(e.id, new Set()).get(e.id)).add(f.surface);
            } else {
                const acc = (exp.accepted ?? []).filter((e) => entryMatches(e, f, classes, text));
                const safe = acc.length ? [] : (exp.safe ?? []).filter((e) => entryMatches(e, f, classes, text));
                verdict = acc.length ? 'ACCEPTED' : safe.length ? 'FP-DECOY' : 'FP-UNEXPLAINED';
                matched = [...acc, ...safe].map((e) => e.id);
            }
            findings.push({
                app: a.app, surface: f.surface, scanner: f.scanner, id: String(f.id ?? ''), title: f.title ?? '', severity: f.severity,
                confidence: f.confidence ?? null, verdict, matched, classes,
                // Rows from runs before the tier existed count as attention.
                attention: f.attentionTier ? f.attentionTier === 'attention' : true,
                location: typeof f.location === 'string' ? f.location : flat(f.location),
            });
        }
        for (const v of exp.vulns ?? []) {
            const surfaces = entrySurfaces(v, Object.keys(runs));
            const measuredOn = [];
            const notMeasured = [];
            for (const s of surfaces) {
                if (!runs[s]) { notMeasured.push({ surface: s, reason: 'surface not run' }); continue; }
                if (LIVE.has(s) && v.requiresWrite === true) { notMeasured.push({ surface: s, reason: 'needs a write request (never sent live)' }); continue; }
                if (s === 'live' && v.requires === 'session') { notMeasured.push({ surface: s, reason: 'needs a signed-in session' }); continue; }
                const cov = coverers(v.class, s, Object.keys(runs[s]), rules);
                if (cov.length > 0 && cov.every((n) => NOT_RUN.has(runs[s][n].status))) {
                    notMeasured.push({ surface: s, reason: `every scanner for ${v.class} did not run: ${cov.map((n) => `${n} ${runs[s][n].status}`).join(', ')}` });
                } else measuredOn.push(s);
            }
            const detectedOn = [...(hits.get(v.id) ?? [])].filter((s) => surfaces.includes(s)).sort();
            const status = detectedOn.length ? 'detected' : measuredOn.length ? 'missed' : 'not-measured';
            vulns.push({ app: a.app, id: v.id, class: v.class, severity: v.severity ?? null, surfaces, status, detectedOn, measuredOn, notMeasured });
        }
    }
    // A signed-in finding the signed-out run of the same app also produced is the same issue twice: kept on its surface, left out of the totals.
    const liveKeys = new Set(findings.filter((f) => f.surface === 'live').map((f) => `${f.app}|${f.scanner}|${f.id}`));
    for (const f of findings) if (f.surface === 'live-auth' && liveKeys.has(`${f.app}|${f.scanner}|${f.id}`)) f.alsoSignedOut = true;
    const distinct = findings.filter((f) => !f.alsoSignedOut);

    const scored = vulns.filter((v) => v.status !== 'not-measured');
    const detectionBy = (key, list) => {
        const out = {};
        for (const v of list) {
            const k = key(v);
            out[k] ??= { vulns: 0, detected: 0, missed: 0, notMeasured: 0 };
            out[k].vulns++;
            if (v.status === 'detected') out[k].detected++;
            else if (v.status === 'missed') out[k].missed++;
            else out[k].notMeasured++;
        }
        for (const o of Object.values(out)) o.detectionRate = rate(o.detected, o.detected + o.missed);
        return out;
    };
    const perSurface = {};
    for (const s of SURFACES) {
        const listed = vulns.filter((v) => v.surfaces.includes(s));
        const measured = listed.filter((v) => v.measuredOn.includes(s) || v.detectedOn.includes(s));
        const detected = measured.filter((v) => v.detectedOn.includes(s)).length;
        const fs = findings.filter((f) => f.surface === s);
        perSurface[s] = { vulns: listed.length, measured: measured.length, detected, detectionRate: rate(detected, measured.length), ...fpStats(fs) };
    }
    const summary = {
        vulns: vulns.length, detected: scored.filter((v) => v.status === 'detected').length,
        missed: scored.filter((v) => v.status === 'missed').length, notMeasured: vulns.length - scored.length,
        detectionRate: rate(scored.filter((v) => v.status === 'detected').length, scored.length),
        ...fpStats(distinct), info: counts.info, hidden: counts.hidden, scannerErrors: errors.length,
    };
    return {
        summary,
        perSurface,
        perClass: detectionBy((v) => v.class, vulns),
        perApp: Object.fromEntries(Object.entries(detectionBy((v) => v.app, vulns)).map(([app, d]) => [app, { ...d, ...fpStats(distinct.filter((f) => f.app === app)) }])),
        falseNegatives: vulns.filter((v) => v.status === 'missed').map((v) => v.id).sort(),
        notMeasured: vulns.filter((v) => v.status === 'not-measured').map((v) => ({ id: v.id, why: v.notMeasured })),
        errors,
        vulns,
        findings: findings.sort((x, y) => `${x.app}|${x.surface}|${x.verdict}|${x.scanner}|${x.id}`.localeCompare(`${y.app}|${y.surface}|${y.verdict}|${y.scanner}|${y.id}`)),
    };
}

function fpStats(fs) {
    const n = (v) => fs.filter((f) => f.verdict === v).length;
    const tp = n('TP'); const decoy = n('FP-DECOY'); const unexplained = n('FP-UNEXPLAINED');
    const high = (list) => rate(list.filter((f) => f.confidence === 'high' || f.confidence === 'confirmed').length, list.length);
    const fps = fs.filter((f) => f.verdict.startsWith('FP'));
    // "Needs attention" tier only: what the scanner shows a user first (findings without `attention` count as in it).
    const att = fs.filter((f) => f.attention !== false);
    const attTp = att.filter((f) => f.verdict === 'TP').length;
    const attFp = att.filter((f) => f.verdict.startsWith('FP')).length;
    return {
        tp, fpDecoy: decoy, fpUnexplained: unexplained, accepted: n('ACCEPTED'),
        fpRate: rate(decoy + unexplained, tp + decoy + unexplained),
        tpAttention: attTp, fpAttention: attFp, fpRateAttention: rate(attFp, attTp + attFp),
        verifiedTp: high(fs.filter((f) => f.verdict === 'TP')), verifiedFp: high(fps),
    };
}

/** Lost detections and new false positives, over the apps present in both runs only. */
export function compare(now, old) {
    const appsOf = (r) => new Set([...r.vulns.map((v) => v.app), ...r.findings.map((f) => f.app)]);
    const oldApps = appsOf(old);
    const nowApps = appsOf(now);
    const both = (app) => oldApps.has(app) && nowApps.has(app);
    const was = new Map(old.vulns.map((v) => [v.id, v.status]));
    const regressions = now.vulns.filter((v) => both(v.app) && was.get(v.id) === 'detected' && v.status === 'missed').map((v) => v.id);
    const key = (f) => `${f.app}|${f.surface}|${f.scanner}|${f.id}|${f.title}`;
    const oldFp = new Set(old.findings.filter((f) => f.verdict.startsWith('FP')).map(key));
    const newFps = now.findings.filter((f) => both(f.app) && f.verdict.startsWith('FP') && !oldFp.has(key(f)));
    return { regressions, newFps };
}

/** JSON with object keys sorted, so two runs diff cleanly. */
export function stableJson(value) {
    const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v);
    return `${JSON.stringify(sort(value), null, 2)}\n`;
}

const pct = (r) => (r == null ? '-' : `${Math.round(r * 100)}%`);

function surfaceTable(res) {
    const out = ['| surface | vulns listed | measured | detected | detection | TP | FP | FP rate | TP (attention) | FP (attention) | FP rate (attention) |', '|---|---|---|---|---|---|---|---|---|---|---|'];
    for (const [s, d] of Object.entries(res.perSurface)) out.push(`| ${s} | ${d.vulns} | ${d.measured} | ${d.detected} | ${pct(d.detectionRate)} | ${d.tp} | ${d.fpDecoy + d.fpUnexplained} | ${pct(d.fpRate)} | ${d.tpAttention} | ${d.fpAttention} | ${pct(d.fpRateAttention)} |`);
    const a = res.summary;
    out.push(`| **any** | ${a.vulns} | ${a.detected + a.missed} | ${a.detected} | ${pct(a.detectionRate)} | ${a.tp} | ${a.fpDecoy + a.fpUnexplained} | ${pct(a.fpRate)} | ${a.tpAttention} | ${a.fpAttention} | ${pct(a.fpRateAttention)} |`);
    return out;
}

function classTable(res) {
    const out = ['| class | vulns | detected | missed | not measured | detection |', '|---|---|---|---|---|---|'];
    for (const [c, d] of Object.entries(res.perClass).sort()) out.push(`| ${c} | ${d.vulns} | ${d.detected} | ${d.missed} | ${d.notMeasured} | ${pct(d.detectionRate)} |`);
    return out;
}

/** Totals only: no app, vulnerability id, finding title or file path (for scoring an unseen set without looking). */
export function aggregate(res) {
    const { summary, perSurface, perClass } = res;
    return { summary, perSurface, perClass, scannerErrors: res.errors.length };
}

export function aggregateTable(res) {
    return [...surfaceTable(res), '', ...classTable(res), '', `Scanner errors: ${res.errors.length}; info findings: ${res.summary.info}; hidden: ${res.summary.hidden}`].join('\n');
}

export function table(res) {
    const lines = [];
    if (res.errors.length) {
        lines.push('**Scanner errors (results for their classes are not trustworthy):**', '');
        for (const e of res.errors) lines.push(`- ${e.app} ${e.surface} ${e.scanner}: ${e.status}${e.error ? ` (${String(e.error).slice(0, 160)})` : ''}`);
        lines.push('');
    }
    lines.push('Detection "any surface": a vuln counts once, found on any surface it lists. FP rate strict = every open non-info finding; attention = the "needs attention" tier only. Totals count a signed-in finding the signed-out run also made once.', '');
    lines.push('| app | vulns | detected | missed | not measured | detection | TP | FP decoy | FP unexplained | accepted | FP rate | FP rate (attention) | verified TP | verified FP |');
    lines.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    const row = (name, d) => `| ${name} | ${d.vulns} | ${d.detected} | ${d.missed} | ${d.notMeasured} | ${pct(d.detectionRate)} | ${d.tp} | ${d.fpDecoy} | ${d.fpUnexplained} | ${d.accepted} | ${pct(d.fpRate)} | ${pct(d.fpRateAttention)} | ${pct(d.verifiedTp)} | ${pct(d.verifiedFp)} |`;
    for (const [app, d] of Object.entries(res.perApp)) lines.push(row(app, d));
    lines.push(row('**all (any surface)**', res.summary));
    lines.push('', ...surfaceTable(res));
    lines.push('', ...classTable(res));
    lines.push('', `Missed: ${res.falseNegatives.join(', ') || 'none'}`);
    if (res.notMeasured.length) lines.push(`Not measured: ${res.notMeasured.map((n) => `${n.id} (${n.why.map((w) => `${w.surface}: ${w.reason}`).join('; ')})`).join(', ')}`);
    lines.push(`Info findings (not scored): ${res.summary.info}; hidden (suppressed): ${res.summary.hidden}`);
    return lines.join('\n');
}


const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/**
 * One finding of the documented input format into the scorer's shape.
 * Surface: as given, else repo when it names a file, else live.
 */
export function normalizeFinding(f) {
    if (!f || typeof f !== 'object') throw new Error('a finding must be an object');
    const surface = f.surface ?? (f.file ? 'repo' : 'live');
    if (!SURFACES.includes(surface)) throw new Error(`unknown surface ${JSON.stringify(surface)} (known: ${SURFACES.join(', ')})`);
    if (!f.class && !(f.scanner && f.id)) throw new Error('a finding needs "class", or "scanner" and "id" plus a class map');
    const location = f.file ? `${f.file}${f.line ? `:${f.line}` : ''}` : String(f.url ?? '');
    return {
        surface,
        scanner: f.scanner ?? 'scanner',
        // A stable id, so a signed-in finding the signed-out run also made is counted once.
        id: String(f.id ?? `${f.class}@${location}`),
        class: f.class,
        title: f.title ?? '',
        description: f.description ?? '',
        evidence: [f.file && f.url ? f.url : '', f.evidence ?? ''].join(' ').trim(),
        severity: String(f.severity ?? 'medium').toLowerCase(),
        confidence: f.confidence ?? null,
        status: f.status ?? 'open',
        ...(f.attention === undefined ? {} : { attentionTier: f.attention ? 'attention' : 'review' }),
        location,
    };
}

/** score() input for one app: its expected.json, a findings array and the surfaces that ran. */
export function appInput(expected, rawFindings, surfaces) {
    if (!Array.isArray(rawFindings)) throw new Error('the findings file must hold a JSON array');
    return { app: expected.app, expected, findings: rawFindings.map(normalizeFinding), runs: Object.fromEntries(surfaces.map((s) => [s, {}])) };
}

const IS_MAIN = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (IS_MAIN) {
    const argv = process.argv.slice(2);
    const arg = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
    const usage = 'usage: score.mjs --expected <expected.json> --findings <findings.json> | --apps <apps dir> --findings-dir <dir> [--only <prefix>] [--surfaces repo,live] [--class-map <map.json>] [--out <results.json>] [--aggregate-only]';
    try {
        const surfaces = (arg('--surfaces') ?? 'repo,live').split(',').map((s) => s.trim()).filter(Boolean);
        for (const s of surfaces) if (!SURFACES.includes(s)) throw new Error(`unknown surface ${s} (known: ${SURFACES.join(', ')})`);
        const classMap = arg('--class-map') ? readJson(arg('--class-map')) : { rules: [] };
        const apps = [];
        if (arg('--expected') && arg('--findings')) {
            apps.push(appInput(readJson(arg('--expected')), readJson(arg('--findings')), surfaces));
        } else if (arg('--apps') && arg('--findings-dir')) {
            const only = arg('--only') ?? '';
            for (const d of readdirSync(arg('--apps'), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
                const exp = join(arg('--apps'), d.name, 'expected.json');
                if (!d.isDirectory() || !d.name.startsWith(only) || !existsSync(exp)) continue;
                const file = join(arg('--findings-dir'), `${d.name}.json`);
                apps.push(appInput(readJson(exp), existsSync(file) ? readJson(file) : [], surfaces));
            }
            if (apps.length === 0) throw new Error(`no apps/<app>/expected.json under ${arg('--apps')} matching "${only}"`);
        } else {
            console.error(usage);
            process.exit(2);
        }
        const res = score({ apps, classMap });
        if (arg('--out')) writeFileSync(arg('--out'), stableJson(argv.includes('--aggregate-only') ? aggregate(res) : res));
        console.log(argv.includes('--aggregate-only') ? aggregateTable(res) : table(res));
    } catch (err) {
        console.error(`score: ${err.message}`);
        process.exit(1);
    }
}

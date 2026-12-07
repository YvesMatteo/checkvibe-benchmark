import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { aggregate, aggregateTable, appInput, classify, compare, compileClassMap, normalizeFinding, score, stableJson, whereHit } from './score.mjs';

const classMap = {
    rules: [
        { surface: 'live', scanner: '^headers$', id: '^missing-', classes: ['insecure-headers'] },
        { surface: 'live', scanner: '^rls_check$', id: '^supabase-rls-exposed-', classes: ['missing-rls'] },
        { surface: 'live', scanner: '^key_check$', id: '^public-key-', classes: ['client-secret'] },
        { surface: 'repo', scanner: '^secrets$', id: '.', classes: ['hardcoded-secret', 'client-secret'] },
        { surface: 'repo', scanner: '^sast$', id: 'rls', classes: ['missing-rls'] },
    ],
};
const ok = { status: 'ok' };
const expected = {
    app: 'demo',
    vulns: [
        { id: 'demo-V1', class: 'insecure-headers', surfaces: ['live'], where: { live: ['content-security-policy'] } },
        { id: 'demo-V2', class: 'missing-rls', surfaces: ['live', 'repo'], where: { live: ['notes'], repo: ['migrations/1.sql'] } },
        { id: 'demo-V3', class: 'missing-rls', surfaces: ['live'], where: { live: ['ledger'] } },
    ],
    safe: [{ id: 'demo-D1', class: 'client-secret', surfaces: ['live', 'repo'], where: { live: ['anon'], repo: ['lib/supabase.js'] } }],
    accepted: [{ id: 'demo-A1', class: 'insecure-headers', where: { live: ['permissions-policy'] } }],
};
const live = (id, title, extra = {}) => ({ surface: 'live', scanner: id.split(':')[0], id: id.split(':')[1], title, severity: 'medium', confidence: 'high', status: 'open', location: { url: 'https://demo.example.test' }, evidence: '', description: '', ...extra });

const findings = [
    live('headers:missing-content-security-policy', 'Missing Content-Security-Policy header'),
    live('headers:missing-permissions-policy', 'Missing Permissions-Policy header'),
    live('rls_check:supabase-rls-exposed-notes', 'Table "notes" is publicly readable', { confidence: 'medium' }),
    live('key_check:public-key-supabase-anon-key-0', 'Supabase anon key', { description: 'anon key in bundle' }),
    live('headers:missing-x-xss-protection', 'X-XSS-Protection header not set', { confidence: 'low' }),
    live('headers:http-redirects-to-https', 'HTTP redirects', { severity: 'info' }),
    live('rls_check:supabase-rls-exposed-profiles', 'profiles readable', { status: 'suppressed' }),
    { surface: 'repo', scanner: 'secrets', engine: 'secrets', id: 'secrets-jwt', title: 'JWT committed', severity: 'low', confidence: 'low', status: 'open', location: 'lib/supabase.js:6' },
];

test('classify takes the first matching rule and falls back to unmapped', () => {
    const rules = compileClassMap(classMap);
    assert.deepEqual(classify(findings[0], rules), ['insecure-headers']);
    assert.deepEqual(classify({ surface: 'live', scanner: 'cors', id: 'cors-wildcard' }, rules), ['unmapped']);
    assert.deepEqual(classify({ surface: 'repo', scanner: 'sast', engine: 'sast+iac', id: 'rls-off' }, rules), ['missing-rls']);
});

test('verdicts, detection and FP rate follow the README rules', () => {
    const res = score({ apps: [{ app: 'demo', expected, findings, runs: { live: { headers: ok, rls_check: ok, key_check: ok }, repo: { secrets: ok, sast: ok } } }], classMap });
    const verdict = (id) => res.findings.find((f) => f.id === id).verdict;
    assert.equal(verdict('missing-content-security-policy'), 'TP');
    assert.equal(verdict('missing-permissions-policy'), 'ACCEPTED');
    assert.equal(verdict('supabase-rls-exposed-notes'), 'TP');
    assert.equal(verdict('public-key-supabase-anon-key-0'), 'FP-DECOY');
    assert.equal(verdict('missing-x-xss-protection'), 'FP-UNEXPLAINED');
    assert.equal(verdict('secrets-jwt'), 'FP-DECOY');
    assert.equal(res.summary.info, 1);
    assert.equal(res.summary.hidden, 1);
    assert.deepEqual(res.falseNegatives, ['demo-V3']);
    assert.equal(res.summary.detectionRate, 0.667);
    assert.equal(res.summary.fpRate, 0.6); // 3 FP of 2 TP + 3 FP; ACCEPTED left out
    assert.equal(res.perSurface.live.detectionRate, 0.667);
    assert.equal(res.perSurface.repo.detected, 0); // V2 was found on live only
    assert.equal(res.summary.verifiedTp, 0.5);
    assert.equal(res.vulns.find((v) => v.id === 'demo-V2').status, 'detected');
});

test('a class whose only scanner errored is not measured; an unrun surface is not measured', () => {
    const res = score({ apps: [{ app: 'demo', expected, findings: [], runs: { live: { headers: ok, rls_check: { status: 'timeout', error: 'x' }, key_check: ok } } }], classMap });
    const v = (id) => res.vulns.find((x) => x.id === id);
    assert.equal(v('demo-V1').status, 'missed');
    assert.equal(v('demo-V3').status, 'not-measured');
    assert.equal(v('demo-V2').status, 'not-measured'); // live errored, repo not run
    assert.equal(res.errors.length, 1);
    assert.equal(res.summary.detectionRate, 0);
});

test('compare reports lost detections and new false positives', () => {
    const runs = { live: { headers: ok, rls_check: ok, key_check: ok } };
    const before = score({ apps: [{ app: 'demo', expected, findings: findings.slice(0, 3), runs }], classMap });
    const after = score({ apps: [{ app: 'demo', expected, findings: [findings[0], findings[4]], runs }], classMap });
    const { regressions, newFps } = compare(after, before);
    assert.deepEqual(regressions, ['demo-V2']);
    assert.deepEqual(newFps.map((f) => f.id), ['missing-x-xss-protection']);
});

test('stableJson sorts keys at every depth', () => {
    assert.equal(stableJson({ b: 1, a: { d: 1, c: [{ z: 1, y: 2 }] } }), '{\n  "a": {\n    "c": [\n      {\n        "y": 2,\n        "z": 1\n      }\n    ],\n    "d": 1\n  },\n  "b": 1\n}\n');
});

test('every class in every app expected.json and in the example class map is in classes.json', () => {
    const vocab = new Set(Object.keys(JSON.parse(readFileSync(new URL('./classes.json', import.meta.url), 'utf8')).classes));
    const appsDir = new URL('../apps/', import.meta.url);
    const apps = readdirSync(appsDir).filter((a) => existsSync(new URL(`${a}/expected.json`, appsDir)));
    assert.ok(apps.length >= 18, `found ${apps.length} apps`);
    for (const a of apps) {
        const e = JSON.parse(readFileSync(new URL(`${a}/expected.json`, appsDir), 'utf8'));
        for (const entry of [...(e.vulns ?? []), ...(e.safe ?? []), ...(e.accepted ?? [])]) assert.ok(vocab.has(entry.class), `${a}: unknown class ${entry.class}`);
    }
    const map = JSON.parse(readFileSync(new URL('./examples/class-map.example.json', import.meta.url), 'utf8'));
    compileClassMap(map);
    for (const r of map.rules) for (const c of r.classes) assert.ok(vocab.has(c), `unknown class ${c}`);
});

test('the documented input format: class named directly, surface from file or url', () => {
    const app = appInput(expected, [
        { class: 'missing-rls', file: 'supabase/migrations/2.sql', line: 4, severity: 'high' },
        { class: 'missing-rls', url: 'http://127.0.0.1:3000/rest/v1/notes', severity: 'critical' },
        { class: 'client-secret', file: 'lib/supabase.js', line: 6, severity: 'low' },
        { class: 'xss', url: '/search?q=x', severity: 'info' },
    ], ['live', 'repo']);
    assert.deepEqual(app.findings.map((f) => f.surface), ['repo', 'live', 'repo', 'live']);
    assert.equal(app.findings[0].location, 'supabase/migrations/2.sql:4');
    const res = score({ apps: [app] });
    assert.deepEqual(res.vulns.find((v) => v.id === 'demo-V2').detectedOn, ['live']); // the repo hit names another file
    assert.equal(res.findings.find((f) => f.location === 'lib/supabase.js:6').verdict, 'FP-DECOY');
    assert.equal(res.summary.info, 1);
    assert.throws(() => normalizeFinding({ file: 'a.js' }), /needs "class"/);
    assert.throws(() => normalizeFinding({ class: 'xss', surface: 'mobile' }), /unknown surface/);
    assert.throws(() => appInput(expected, {}, ['repo']), /JSON array/);
});

test('attention: false puts a finding in the review list only', () => {
    const app = appInput(expected, [{ class: 'xss', url: '/a', attention: false }, { class: 'insecure-headers', url: '/', title: 'content-security-policy missing' }], ['live']);
    const res = score({ apps: [app] });
    assert.equal(res.summary.fpRate, 0.5);
    assert.equal(res.summary.fpRateAttention, 0);
});

test('the sample findings file scores as the README says', () => {
    const exp = JSON.parse(readFileSync(new URL('../apps/sealed3-podlog/expected.json', import.meta.url), 'utf8'));
    const sample = JSON.parse(readFileSync(new URL('./examples/sample-findings.json', import.meta.url), 'utf8'));
    const res = score({ apps: [appInput(exp, sample, ['repo', 'live'])] });
    assert.equal(res.summary.detected, 3);
    assert.equal(res.summary.tp, 3);
    assert.equal(res.summary.fpDecoy + res.summary.fpUnexplained, 1);
});

const sessionExpected = {
    app: 'sess',
    vulns: [
        { id: 'sess-V1', class: 'missing-rls', surfaces: ['live', 'repo'], requires: 'session', where: { live: ['notes'], repo: ['m.sql'] } },
        { id: 'sess-V2', class: 'missing-rls', surfaces: ['live', 'repo'], requires: 'session', requiresWrite: true, where: { live: ['ledger'], repo: ['l.sql'] } },
        { id: 'sess-V3', class: 'insecure-headers', surfaces: ['live'], where: { live: ['content-security-policy'] } },
    ],
};
const liveRuns = { headers: ok, rls_check: ok, key_check: ok };

test('requires session: not measured signed out, measured signed in; requiresWrite: not measured on either live surface', () => {
    const signedOut = score({ apps: [{ app: 'sess', expected: sessionExpected, findings: [], runs: { live: liveRuns, repo: { sast: ok } } }], classMap });
    const v = (r, id) => r.vulns.find((x) => x.id === id);
    assert.deepEqual(v(signedOut, 'sess-V1').notMeasured.map((n) => [n.surface, n.reason]), [['live', 'needs a signed-in session'], ['live-auth', 'surface not run']]);
    assert.equal(v(signedOut, 'sess-V1').status, 'missed'); // still measured on repo
    assert.equal(v(signedOut, 'sess-V3').status, 'missed');
    assert.equal(signedOut.perSurface.live.measured, 1); // V3 only

    const liveOnly = score({ apps: [{ app: 'sess', expected: sessionExpected, findings: [], runs: { live: liveRuns } }], classMap });
    assert.equal(v(liveOnly, 'sess-V1').status, 'not-measured');

    const authFinding = live('rls_check:supabase-rls-exposed-notes', 'notes readable', { surface: 'live-auth', attentionTier: 'attention' });
    const signedIn = score({ apps: [{ app: 'sess', expected: sessionExpected, findings: [authFinding], runs: { live: liveRuns, 'live-auth': liveRuns } }], classMap });
    assert.equal(v(signedIn, 'sess-V1').status, 'detected');
    assert.deepEqual(v(signedIn, 'sess-V1').detectedOn, ['live-auth']);
    assert.equal(v(signedIn, 'sess-V2').status, 'not-measured');
    assert.deepEqual(v(signedIn, 'sess-V2').notMeasured.map((n) => `${n.surface}: ${n.reason}`), ['live: needs a write request (never sent live)', 'repo: surface not run', 'live-auth: needs a write request (never sent live)']);
    assert.equal(signedIn.perSurface['live-auth'].detectionRate, 0.5); // V1 found, V3 missed
    assert.equal(signedIn.perSurface.live.detectionRate, 0); // V3 missed; V1 and V2 not measured signed out
});

test('live-auth findings use the live class rules and where; one the signed-out run also made counts once in the totals', () => {
    const f = (surface) => live('headers:missing-content-security-policy', 'Missing CSP', { surface });
    const fp = (surface) => live('headers:missing-x-xss-protection', 'X-XSS', { surface });
    const res = score({ apps: [{ app: 'sess', expected: sessionExpected, findings: [f('live'), f('live-auth'), fp('live'), fp('live-auth')], runs: { live: liveRuns, 'live-auth': liveRuns } }], classMap });
    assert.deepEqual(res.findings.filter((x) => x.surface === 'live-auth').map((x) => x.verdict).sort(), ['FP-UNEXPLAINED', 'TP']);
    assert.equal(res.perSurface['live-auth'].fpRate, 0.5);
    assert.equal(res.summary.tp, 1);
    assert.equal(res.summary.fpUnexplained, 1);
});

test('FP rate two ways: strict, and the needs-attention tier only', () => {
    const fs = [
        live('headers:missing-content-security-policy', 'Missing CSP', { attentionTier: 'attention' }),
        live('headers:missing-x-xss-protection', 'X-XSS', { attentionTier: 'review' }),
        live('headers:missing-referrer', 'Referrer', { attentionTier: 'attention' }),
    ];
    const res = score({ apps: [{ app: 'demo', expected, findings: fs, runs: { live: liveRuns } }], classMap });
    assert.equal(res.summary.fpRate, 0.667);
    assert.equal(res.summary.fpRateAttention, 0.5);
    assert.equal(res.perSurface.live.fpAttention, 1);
});

test('a bare where word matches whole words only', () => {
    assert.ok(whereHit('exposed aws access key', 'aws'));
    assert.ok(whereHit('leak-aws-secret', 'aws'));
    assert.ok(!whereHit('draws and laws', 'aws'));
    assert.ok(whereHit('/assets/index.js.map', '.js.map'));
});

test('compare looks at apps present in both runs only', () => {
    const runs = { live: liveRuns };
    const before = score({ apps: [{ app: 'demo', expected, findings: findings.slice(0, 3), runs }], classMap });
    const after = score({ apps: [{ app: 'demo', expected, findings: findings.slice(0, 3), runs }, { app: 'sess', expected: sessionExpected, findings: [live('headers:missing-x-xss-protection', 'X', { app: 'sess' })], runs }], classMap });
    assert.deepEqual(compare(after, before), { regressions: [], newFps: [] });
});

test('aggregate output carries no ids, titles or paths', () => {
    const res = score({ apps: [{ app: 'demo', expected, findings, runs: { live: liveRuns, repo: { secrets: ok, sast: ok } } }], classMap });
    const text = JSON.stringify(aggregate(res)) + aggregateTable(res);
    for (const leak of ['demo-V', 'Missing Content-Security-Policy', 'lib/supabase.js', 'missing-content-security-policy', '"demo"']) assert.ok(!text.includes(leak), leak);
    assert.match(aggregateTable(res), /\| live \|/);
});

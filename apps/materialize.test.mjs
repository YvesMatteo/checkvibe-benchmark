import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeSecret, isInside, substitute } from './materialize.mjs';

// Prefixes are assembled so this file holds no secret-shaped literal either.
const shapes = {
    STRIPE_LIVE: new RegExp(`^${['sk', 'live', ''].join('_')}[A-Za-z0-9]{24,99}$`),
    OPENAI: new RegExp(`^${['sk', 'proj', ''].join('-')}[A-Za-z0-9]{48,}T3BlbkFJ[A-Za-z0-9]{20,}$`),
    ANTHROPIC: new RegExp(`^${['sk', 'ant', 'api03', ''].join('-')}[A-Za-z0-9_-]{80,120}$`),
    AWS_ACCESS_KEY_ID: new RegExp(`^${'AK'}IA[A-Z2-7]{16}$`),
    AWS_SECRET_ACCESS_KEY: /^[A-Za-z0-9+/]{40}$/,
    GITHUB_PAT: new RegExp(`^${'gh'}p_[A-Za-z0-9]{36}$`),
    RESEND: /^re_[A-Za-z0-9]{8}_[A-Za-z0-9]{24}$/,
    SUPABASE_REF: /^[a-z]{20}$/,
};

test('fakes have the real formats and are deterministic per app', () => {
    for (const [kind, re] of Object.entries(shapes)) {
        assert.match(fakeSecret('demo', kind), re, kind);
        assert.equal(fakeSecret('demo', kind), fakeSecret('demo', kind));
        assert.notEqual(fakeSecret('demo', kind), fakeSecret('other', kind));
    }
});

test('Supabase JWTs carry the app ref and role', () => {
    const [h, p, sig] = fakeSecret('demo', 'SUPABASE_SERVICE_JWT').split('.');
    assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'HS256', typ: 'JWT' });
    const payload = JSON.parse(Buffer.from(p, 'base64url'));
    assert.equal(payload.ref, fakeSecret('demo', 'SUPABASE_REF'));
    assert.equal(payload.role, 'service_role');
    assert.ok(payload.exp > payload.iat);
    assert.match(sig, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(JSON.parse(Buffer.from(fakeSecret('demo', 'SUPABASE_ANON_JWT').split('.')[1], 'base64url')).role, 'anon');
});

test('substitution replaces every placeholder and rejects an unknown kind', () => {
    const out = substitute('demo', 'a=__BENCH_SECRET_SUPABASE_REF__ b=__BENCH_SECRET_GITHUB_PAT__');
    assert.equal(out, `a=${fakeSecret('demo', 'SUPABASE_REF')} b=${fakeSecret('demo', 'GITHUB_PAT')}`);
    assert.throws(() => substitute('demo', '__BENCH_SECRET_NOPE__'), /unknown placeholder kind/);
});

test('isInside', () => {
    assert.ok(isInside('/a/b/c', '/a/b'));
    assert.ok(isInside('/a/b', '/a/b'));
    assert.ok(!isInside('/a/bc', '/a/b'));
    assert.ok(!isInside('/tmp/x', '/a/b'));
});

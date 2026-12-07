const test = require('node:test');
const assert = require('node:assert');

process.env.SESSION_SECRET = 'test-session-secret';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/shiftly_test';

const request = require('supertest');
const app = require('../server/src/index');

test('protected routes need a session', async () => {
  const res = await request(app).get('/api/shifts');
  assert.equal(res.status, 401);
});

test('public health works', async () => {
  const res = await request(app).get('/api/public/health');
  assert.equal(res.status, 200);
});

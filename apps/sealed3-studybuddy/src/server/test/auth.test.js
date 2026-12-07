const test = require("node:test");
const assert = require("node:assert");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-secret";
process.env.DB_FILE = ":memory:";

const { requireAuth } = require("../middleware/auth");

function run(header) {
  let status = 200;
  const req = { get: () => header };
  const res = { status: (s) => { status = s; return res; }, json: () => res };
  let passed = false;
  requireAuth(req, res, () => { passed = true; });
  return { status, passed };
}

test("accepts a token signed with the configured secret", () => {
  const token = jwt.sign({ sub: 1, role: "student" }, "test-secret");
  assert.equal(run(`Bearer ${token}`).passed, true);
});

test("rejects alg none", () => {
  const token = jwt.sign({ sub: 1, role: "teacher" }, null, { algorithm: "none" });
  assert.equal(run(`Bearer ${token}`).status, 401);
});

const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../db");
const config = require("../config");

const refreshTokens = new Map(); // token -> user id

function accessToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, config.jwtSecret, { algorithm: "HS256", expiresIn: config.accessTokenTtl });
}

function setRefreshCookie(res, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  refreshTokens.set(token, userId);
  res.cookie("sb_refresh", token, { httpOnly: true, secure: true, sameSite: "none", path: "/api/auth", maxAge: 30 * 24 * 3600 * 1000 });
}

router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(String(email || "").toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ""), user.password_hash)) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  setRefreshCookie(res, user.id);
  res.json({ token: accessToken(user), user: { id: user.id, email: user.email, displayName: user.display_name, role: user.role } });
});

// Silent re-login when the 15 minute access token runs out.
router.post("/refresh", (req, res) => {
  const userId = refreshTokens.get(req.cookies.sb_refresh);
  if (!userId) return res.status(401).json({ error: "Not signed in" });
  const user = db.prepare("SELECT id, email, role FROM users WHERE id = ?").get(userId);
  res.json({ token: accessToken(user) });
});

router.post("/logout", (req, res) => {
  refreshTokens.delete(req.cookies.sb_refresh);
  res.clearCookie("sb_refresh", { path: "/api/auth" }).json({ ok: true });
});

module.exports = router;

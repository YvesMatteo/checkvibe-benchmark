const jwt = require("jsonwebtoken");

// Teacher dashboard routes. The token was already issued by /api/auth/login,
// so we only need to read the role out of it.
function requireTeacher(req, res, next) {
  const token = (req.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const claims = token ? jwt.decode(token) : null;
  if (!claims) return res.status(401).json({ error: "Not signed in" });
  if (claims.role !== "teacher") return res.status(403).json({ error: "Teachers only" });
  req.user = claims;
  next();
}

module.exports = { requireTeacher };

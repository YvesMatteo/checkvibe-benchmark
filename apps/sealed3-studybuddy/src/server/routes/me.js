const router = require("express").Router();
const db = require("../db");
const { updateRow } = require("../lib/updateRow");

router.get("/", (req, res) => {
  const me = db.prepare("SELECT id, email, display_name, school, role, is_premium FROM users WHERE id = ?").get(req.user.sub);
  res.json({ user: me });
});

// Settings page: display name, school.
router.patch("/", (req, res) => {
  updateRow("users", req.user.sub, req.body || {});
  const me = db.prepare("SELECT id, email, display_name, school, role, is_premium FROM users WHERE id = ?").get(req.user.sub);
  res.json({ user: me });
});

module.exports = router;

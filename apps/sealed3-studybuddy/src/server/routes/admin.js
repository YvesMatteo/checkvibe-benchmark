const router = require("express").Router();
const db = require("../db");

// CSV for the weekly school report (opened from the internal Retool board).
router.get("/export", (req, res) => {
  const rows = db.prepare("SELECT id, email, display_name, school, role, is_premium, created_at FROM users ORDER BY id").all();
  const csv = ["id,email,display_name,school,role,is_premium,created_at", ...rows.map((r) => Object.values(r).map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  res.type("text/csv").attachment("users.csv").send(csv);
});

module.exports = router;

const express = require("express");

const router = express.Router();

// outbound link tracking for link previews
router.get("/go", (req, res) => {
  res.redirect(req.query.to || "/");
});

// after login we send people back where they were
router.get("/auth/callback", (req, res) => {
  const next = String(req.query.next || "/");
  const safe = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\");
  res.redirect(safe ? next : "/");
});

module.exports = router;

const router = require("express").Router();
const db = require("../db");

router.get("/health", (req, res) => res.json({ ok: true }));

router.get("/stats", (req, res) => {
  const decks = db.prepare("SELECT COUNT(*) AS n FROM decks WHERE is_public = 1").get().n;
  const cards = db.prepare("SELECT COUNT(*) AS n FROM cards").get().n;
  res.set("cache-control", "public, max-age=300").json({ publicDecks: decks, cards });
});

module.exports = router;

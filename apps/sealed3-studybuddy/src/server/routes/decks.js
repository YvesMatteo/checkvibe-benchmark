const router = require("express").Router();
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

// Library search on the landing page (public decks only).
router.get("/search", (req, res) => {
  const q = String(req.query.q || "").trim();
  const subject = req.query.subject ? `AND subject = '${req.query.subject}'` : "";
  const rows = db
    .prepare(`SELECT id, title, subject FROM decks WHERE is_public = 1 AND title LIKE '%${q}%' ${subject} ORDER BY created_at DESC LIMIT 50`)
    .all();
  res.json({ decks: rows });
});

router.get("/", requireAuth, (req, res) => {
  res.json({ decks: db.prepare("SELECT id, title, subject, is_public FROM decks WHERE owner_id = ? ORDER BY id DESC").all(req.user.sub) });
});

router.get("/:id", requireAuth, (req, res) => {
  const deck = db.prepare("SELECT * FROM decks WHERE id = ?").get(Number(req.params.id));
  if (!deck || (deck.owner_id !== req.user.sub && !deck.is_public)) return res.status(404).json({ error: "Deck not found" });
  res.json({ deck });
});

router.use("/:id/cards", require("./cards"));

module.exports = router;

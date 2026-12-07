const router = require("express").Router({ mergeParams: true });
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const SORTS = { position: "position", hardest: "ease ASC", easiest: "ease DESC", newest: "id DESC" };

router.get("/", requireAuth, (req, res) => {
  const deck = db.prepare("SELECT owner_id, is_public FROM decks WHERE id = ?").get(Number(req.params.id));
  if (!deck || (deck.owner_id !== req.user.sub && !deck.is_public)) return res.status(404).json({ error: "Deck not found" });
  const order = SORTS[req.query.sort] || SORTS.position;
  const cards = db.prepare(`SELECT id, front, back, ease FROM cards WHERE deck_id = ? ORDER BY ${order}`).all(Number(req.params.id));
  res.json({ cards });
});

module.exports = router;

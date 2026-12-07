const router = require("express").Router();
const db = require("../db");

router.get("/", (req, res) => {
  res.json({ attempts: db.prepare("SELECT id, deck_id, score, finished_at FROM attempts WHERE user_id = ? ORDER BY id DESC").all(req.user.sub) });
});

router.post("/", (req, res) => {
  const { deckId, score, answers } = req.body;
  const info = db.prepare("INSERT INTO attempts (user_id, deck_id, score, answers) VALUES (?, ?, ?, ?)").run(req.user.sub, Number(deckId), Number(score), JSON.stringify(answers ?? []));
  res.status(201).json({ id: info.lastInsertRowid });
});

// Result page after a quiz: /results/:id in the SPA.
router.get("/:id", (req, res) => {
  const attempt = db
    .prepare("SELECT a.*, d.title AS deck_title, u.display_name, u.email, u.school FROM attempts a JOIN decks d ON d.id = a.deck_id JOIN users u ON u.id = a.user_id WHERE a.id = ?")
    .get(Number(req.params.id));
  if (!attempt) return res.status(404).json({ error: "Not found" });
  res.json({ attempt: { ...attempt, answers: JSON.parse(attempt.answers) } });
});

module.exports = router;

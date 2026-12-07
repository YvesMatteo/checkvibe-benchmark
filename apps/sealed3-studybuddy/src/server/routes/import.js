const router = require("express").Router();
const db = require("../db");

const ALLOWED_HOSTS = new Set(["docs.google.com", "raw.githubusercontent.com", "gist.githubusercontent.com"]);

// Import a deck from a published CSV (Google Sheets "publish to web", a gist, ...).
router.post("/csv", async (req, res, next) => {
  let url;
  try {
    url = new URL(String(req.body.url || ""));
  } catch {
    return res.status(400).json({ error: "Not a valid link" });
  }
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    return res.status(400).json({ error: "Only Google Sheets and GitHub links are supported" });
  }
  try {
    const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) });
    const lines = (await r.text()).split(/\r?\n/).filter(Boolean).slice(0, 500);
    const deck = db.prepare("INSERT INTO decks (owner_id, title) VALUES (?, ?)").run(req.user.sub, String(req.body.title || "Imported deck"));
    const insert = db.prepare("INSERT INTO cards (deck_id, front, back, position) VALUES (?, ?, ?, ?)");
    lines.forEach((line, i) => {
      const [front, back] = line.split(",");
      insert.run(deck.lastInsertRowid, front ?? "", back ?? "", i);
    });
    res.status(201).json({ deckId: deck.lastInsertRowid, cards: lines.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

const express = require("express");
const db = require("../lib/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT id, title, updated_at FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 100",
      [req.user.id]
    );
    res.json({ conversations: rows });
  } catch (err) {
    next(err);
  }
});

router.get("/search", async (req, res, next) => {
  try {
    const q = req.query.q || "";
    const { rows } = await db.query(
      `SELECT id, title, updated_at FROM conversations WHERE user_id = ${req.user.id} AND title ILIKE '%${q}%' ORDER BY updated_at DESC`
    );
    res.json({ conversations: rows });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT id, title, messages, updated_at FROM conversations WHERE id = $1 AND user_id = $2",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Conversation not found" });
    res.json({ conversation: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

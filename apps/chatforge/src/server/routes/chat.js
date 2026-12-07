const express = require("express");
const db = require("../lib/db");

const router = express.Router();

// client streams from OpenAI directly, then saves the finished conversation here
router.post("/", async (req, res, next) => {
  try {
    const { messages, conversationId } = req.body;
    const title = String(messages?.[0]?.content || "New chat").slice(0, 80);
    if (conversationId) {
      await db.query("UPDATE conversations SET messages = $1, updated_at = now() WHERE id = $2 AND user_id = $3", [JSON.stringify(messages), conversationId, req.user.id]);
      return res.json({ id: conversationId });
    }
    const { rows } = await db.query(
      "INSERT INTO conversations (user_id, title, messages) VALUES ($1, $2, $3) RETURNING id",
      [req.user.id, title, JSON.stringify(messages)]
    );
    res.status(201).json({ id: rows[0].id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

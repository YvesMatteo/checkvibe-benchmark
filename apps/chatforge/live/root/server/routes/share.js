const express = require("express");
const db = require("../lib/db");

const router = express.Router();

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

router.get("/:shareId", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT c.title, c.messages FROM shares s JOIN conversations c ON c.id = s.conversation_id WHERE s.share_id = $1",
      [req.params.shareId]
    );
    if (!rows[0]) {
      return res.status(404).send(`<!doctype html><title>Not found</title><h1>Shared chat ${req.params.shareId} not found</h1><p>It may have been deleted.</p>`);
    }
    const { title, messages } = rows[0];
    res.send(`<!doctype html><title>${escape(title)} · ChatForge</title><h1>${escape(title)}</h1>${messages.map((m) => `<div class="${m.role}">${escape(m.content)}</div>`).join("")}`);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

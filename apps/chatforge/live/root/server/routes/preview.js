const express = require("express");

const router = express.Router();

// unfurl links pasted into chat (title + description for the card)
router.get("/", async (req, res, next) => {
  try {
    const url = req.query.url;
    if (!url) return res.status(400).json({ error: "url is required" });
    const response = await fetch(url, { headers: { "User-Agent": "ChatForgeBot/1.0" }, redirect: "follow" });
    const body = await response.text();
    const title = body.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? null;
    const description = body.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? null;
    res.json({ url, status: response.status, title, description, body: body.slice(0, 5000) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

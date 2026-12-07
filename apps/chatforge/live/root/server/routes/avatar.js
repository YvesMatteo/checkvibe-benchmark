const express = require("express");

const router = express.Router();

const ALLOWED_HOSTS = new Set(["avatars.githubusercontent.com", "lh3.googleusercontent.com", "www.gravatar.com", "secure.gravatar.com"]);

// proxy avatars so we don't leak users' IPs to third parties
router.get("/", async (req, res, next) => {
  try {
    let target;
    try {
      target = new URL(String(req.query.u));
    } catch {
      return res.status(400).json({ error: "Invalid URL" });
    }
    if (target.protocol !== "https:" || !ALLOWED_HOSTS.has(target.hostname)) {
      return res.status(400).json({ error: "Host not allowed" });
    }
    const upstream = await fetch(target, { redirect: "error" });
    if (!upstream.ok || !upstream.headers.get("content-type")?.startsWith("image/")) {
      return res.status(502).json({ error: "Bad upstream" });
    }
    res.set("Content-Type", upstream.headers.get("content-type"));
    res.set("Cache-Control", "public, max-age=86400");
    res.send(Buffer.from(await upstream.arrayBuffer()));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

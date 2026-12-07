require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");

const db = require("./lib/db");
const auth = require("./middleware/auth");
const errorHandler = require("./middleware/errors");

const ROOT = path.resolve(__dirname, "..");
const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// built client
app.use(express.static(path.join(ROOT, "client/dist")));
// Apple Pay domain verification + security.txt live under /.well-known in the repo root
app.use(express.static(ROOT, { dotfiles: "allow", index: false }));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/preview", require("./routes/preview"));
app.use("/api/avatar", require("./routes/avatar"));
app.use("/", require("./routes/redirect"));
app.use("/s", require("./routes/share"));

app.use("/api", auth);
app.use("/api/conversations", require("./routes/conversations"));
app.use("/api/chat", require("./routes/chat"));
app.get("/api/me", async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT id, email, avatar_url FROM users WHERE id = $1", [req.user.id]);
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

// SPA fallback
app.get("*", (req, res) => res.sendFile(path.join(ROOT, "client/dist/index.html")));

app.use(errorHandler);

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`chatforge listening on ${port}`));

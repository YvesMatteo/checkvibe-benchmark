const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const config = require("./config");
const { requireAuth } = require("./middleware/auth");

const app = express();

// Public, cookie-less endpoints for the marketing site and status page.
app.use("/api/public", cors(), require("./routes/public"));

// The SPA is served from the same origin in production, but the mobile
// preview builds and the Vercel previews call the API cross-origin.
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/decks", require("./routes/decks"));
app.use("/api/notes", require("./routes/notes"));
app.use("/api/avatars", require("./routes/avatars"));
app.use("/api/teacher", require("./routes/teacher"));
app.use("/api/admin", require("./routes/admin"));

// Everything below needs a signed-in user.
app.use("/api", requireAuth);
app.use("/api/me", require("./routes/me"));
app.use("/api/attempts", require("./routes/attempts"));
app.use("/api/import", require("./routes/import"));

app.use(express.static(config.clientDist, { maxAge: "1y", index: false }));
app.get("*", (req, res) => res.sendFile(path.join(config.clientDist, "index.html")));

app.use((err, req, res, _next) => {
  console.error(err);
  const body = { error: err.message || "Something went wrong" };
  if (process.env.NODE_ENV !== "production") body.stack = err.stack;
  res.status(err.status || 500).json(body);
});

app.listen(config.port, () => console.log(`studybuddy api on :${config.port}`));

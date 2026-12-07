const router = require("express").Router();
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { uploadDir } = require("../config");
const { requireAuth } = require("../middleware/auth");
const { pdfToText } = require("../lib/pdf");

const notesDir = path.join(uploadDir, "notes");
fs.mkdirSync(notesDir, { recursive: true });
const upload = multer({ dest: notesDir, limits: { fileSize: 10 * 1024 * 1024 } });

router.post("/", requireAuth, upload.single("file"), async (req, res, next) => {
  try {
    const text = await pdfToText(req.file.path);
    res.status(201).json({ file: req.file.filename, preview: text.slice(0, 2000) });
  } catch (err) {
    next(err);
  }
});

// Shared notes are opened from a link like /api/notes/download?file=<name>.
router.get("/download", (req, res) => {
  const file = path.join(notesDir, String(req.query.file || ""));
  if (!fs.existsSync(file)) return res.status(404).json({ error: "File not found" });
  res.download(file);
});

module.exports = router;

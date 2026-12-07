const router = require("express").Router();
const path = require("path");
const { uploadDir } = require("../config");

const avatarDir = path.resolve(uploadDir, "avatars");

router.get("/:file", (req, res) => {
  const name = path.basename(req.params.file);
  const full = path.resolve(avatarDir, name);
  if (!full.startsWith(avatarDir + path.sep) || !/\.(png|jpe?g|webp)$/i.test(name)) {
    return res.status(400).json({ error: "Bad file name" });
  }
  res.sendFile(full, { maxAge: "7d" }, (err) => err && res.status(404).end());
});

module.exports = router;

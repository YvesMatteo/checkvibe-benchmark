const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../lib/db");
const { sign } = require("../lib/jwt");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { rows } = await db.query("SELECT id, email, password_hash FROM users WHERE email = $1", [String(email).toLowerCase()]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    res.json({ token: sign(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

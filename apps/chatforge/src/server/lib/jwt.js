const jwt = require("jsonwebtoken");

const SECRET = process.env.JWT_SECRET;

module.exports = {
  sign: (user) => jwt.sign({ sub: user.id, email: user.email }, SECRET, { expiresIn: "7d" }),
  verify: (token) => jwt.verify(token, SECRET),
};

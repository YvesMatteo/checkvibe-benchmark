const path = require("path");

module.exports = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || "__BENCH_SECRET_JWT_SIGNING_SECRET__",
  accessTokenTtl: "15m",
  refreshTokenTtl: "30d",
  dbFile: process.env.DB_FILE || path.join(__dirname, "studybuddy.sqlite"),
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, "uploads"),
  clientDist: path.join(__dirname, "..", "client", "dist"),
};

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message,
    type: err.type,
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

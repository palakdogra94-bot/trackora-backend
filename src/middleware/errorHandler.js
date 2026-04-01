const logger = require("../config/logger");

const errorHandler = (err, req, res, next) => {
  logger.error(err.message, {
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  // Sequelize validation errors
  if (
    err.name === "SequelizeValidationError" ||
    err.name === "SequelizeUniqueConstraintError"
  ) {
    const errors = {};
    err.errors.forEach((e) => {
      errors[e.path] = [e.message];
    });
    return res
      .status(422)
      .json({ success: false, message: "Validation failed", errors });
  }

  // Multer file size error
  if (err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(422)
      .json({ success: false, message: "File size exceeds the 5MB limit." });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error.",
  });
};

module.exports = errorHandler;

function errorHandler(err, req, res, next) {
  console.error("Error:", err.message || err);
  console.error("Stack:", err.stack);

  // Handle specific error types
  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: "Validation error",
      details: err.message,
    });
  }

  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      error: "Invalid token",
    });
  }

  if (err.statusCode === 409) {
    return res.status(409).json({
      error: err.message,
      conflictingSeats: err.conflictingSeats,
    });
  }

  // Default error
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";

  res.status(statusCode).json({
    error: message,
  });
}

module.exports = errorHandler;

function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "Malformed JSON in request body. Please check your JSON syntax.",
    });
  }

  if (err && err.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request payload is too large.",
    });
  }

  return res.status(500).json({
    error: "An unexpected server error occurred.",
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};

function notFoundHandler(req, res, _next) {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
}

module.exports = { notFoundHandler };


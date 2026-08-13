function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.originalUrl}`, code: 'NOT_FOUND' }
  });
}

function errorHandler(err, req, res, next) {
  console.error('[error]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: {
      message: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR'
    }
  });
}

module.exports = { notFoundHandler, errorHandler };

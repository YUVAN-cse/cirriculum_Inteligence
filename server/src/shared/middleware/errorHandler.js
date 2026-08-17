function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.originalUrl}`, code: 'NOT_FOUND' }
  });
}

function errorHandler(err, req, res, next) {
  console.error('[error]', err);
  const status = err.statusCode || 500;
  const body = {
    success: false,
    error: {
      message: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR'
    }
  };
  // Only populated by callers that explicitly attach structured detail
  // (e.g. per-operation simulation validation errors). Every pre-existing
  // error path in the app leaves this unset, so their response shape is
  // unchanged.
  if (err.details) {
    body.error.details = err.details;
  }
  res.status(status).json(body);
}

module.exports = { notFoundHandler, errorHandler };
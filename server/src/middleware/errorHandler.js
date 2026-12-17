export function notFoundHandler(_req, res, _next) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Route not found.' },
  });
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) {
    return;
  }

  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: 'Invalid JSON request body.' },
    });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: 'Invalid JSON request body.' },
    });
    return;
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    res.status(422).json({
      error: { code: 'VALIDATION_ERROR', message: 'Request validation failed.' },
    });
    return;
  }

  console.error('Unhandled API error:', error);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  });
}

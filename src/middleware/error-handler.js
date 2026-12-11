const HttpError = require('../errors/http-error');

function apiNotFound(req, res, next) {
  next(new HttpError(404, 'API endpoint not found.'));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  const statusCode = error instanceof HttpError ? error.statusCode : 500;
  if (statusCode >= 500) {
    console.error('Request failed:', error);
  }

  const response = {
    error: statusCode >= 500 ? 'An unexpected server error occurred.' : error.message
  };
  if (error.details) {
    response.details = error.details;
  }
  res.status(statusCode).json(response);
}

module.exports = { apiNotFound, errorHandler };

const { validationResult } = require('express-validator');
const HttpError = require('../errors/http-error');

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    next();
    return;
  }

  const details = result.array().map(({ location, path, msg }) => ({
    location,
    field: path,
    message: msg
  }));
  next(new HttpError(400, 'Request validation failed.', details));
}

module.exports = validateRequest;

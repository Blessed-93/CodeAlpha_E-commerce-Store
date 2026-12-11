const HttpError = require('../errors/http-error');

function requireAuth(req, res, next) {
  const userId = req.session?.userId;
  const normalizedUserId = String(userId ?? '');

  if (!/^[1-9]\d{0,18}$/.test(normalizedUserId)) {
    next(new HttpError(401, 'Authentication is required to access this resource.'));
    return;
  }

  req.authenticatedUserId = normalizedUserId;
  next();
}

module.exports = requireAuth;

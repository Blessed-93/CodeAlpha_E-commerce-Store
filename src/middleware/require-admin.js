const HttpError = require('../errors/http-error');
const { getUserRole } = require('../services/authorization-service');

async function requireAdmin(req, res, next) {
  const userId = String(req.session?.userId ?? '');
  if (!/^[1-9]\d{0,18}$/.test(userId)) {
    next(new HttpError(401, 'Administrator sign-in is required.'));
    return;
  }

  const role = await getUserRole(userId);
  if (!role) {
    next(new HttpError(401, 'Your session is no longer valid. Please sign in again.'));
    return;
  }
  if (role !== 'admin') {
    next(new HttpError(403, 'Administrator access is required.'));
    return;
  }

  req.authenticatedUserId = userId;
  next();
}

module.exports = requireAdmin;

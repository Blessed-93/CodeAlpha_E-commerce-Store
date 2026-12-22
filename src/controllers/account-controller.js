const HttpError = require('../errors/http-error');
const { cancelOrderForUser } = require('../services/order-status-service');
const {
  changeUserPassword,
  getUserById,
  listUserOrders,
  updateUserProfile
} = require('../services/auth-service');
const { regenerateSession, saveSession } = require('../utils/session');

async function getProfile(req, res) {
  const user = await getUserById(req.authenticatedUserId);
  if (!user) {
    throw new HttpError(401, 'Your session is no longer valid. Please sign in again.');
  }
  res.json({ user });
}

async function updateProfile(req, res) {
  const user = await updateUserProfile(req.authenticatedUserId, {
    fullName: req.body.fullName,
    phone: req.body.phone
  });
  res.json({ user });
}

async function updatePassword(req, res) {
  await changeUserPassword({
    userId: req.authenticatedUserId,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
    sessionId: req.sessionID
  });

  const rememberMe = req.session.cookie.maxAge > 2 * 60 * 60 * 1000;
  await regenerateSession(req);
  req.session.userId = req.authenticatedUserId;
  req.session.cookie.maxAge = rememberMe
    ? 30 * 24 * 60 * 60 * 1000
    : 2 * 60 * 60 * 1000;
  await saveSession(req);
  res.json({ message: 'Password updated successfully.' });
}

async function getOrderHistory(req, res) {
  const orders = await listUserOrders(req.authenticatedUserId);
  res.json({ orders });
}

async function cancelOrder(req, res) {
  const result = await cancelOrderForUser(req.params.reference, req.authenticatedUserId);
  res.json(result);
}

module.exports = { cancelOrder, getOrderHistory, getProfile, updatePassword, updateProfile };

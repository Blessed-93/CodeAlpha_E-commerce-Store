const HttpError = require('../errors/http-error');
const {
  authenticateUser,
  getUserById,
  registerUser
} = require('../services/auth-service');
const { destroySession, regenerateSession, saveSession } = require('../utils/session');

const REMEMBERED_SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const STANDARD_SESSION_MS = 2 * 60 * 60 * 1000;

async function register(req, res) {
  await registerUser({
    fullName: req.body.fullName,
    email: req.body.email,
    phone: req.body.phone,
    password: req.body.password
  });
  res.status(201).json({ message: 'Account created. You can now sign in.' });
}

async function login(req, res) {
  const user = await authenticateUser(req.body.email, req.body.password);
  if (!user) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  await regenerateSession(req);
  req.session.userId = String(user.id);
  req.session.cookie.maxAge = req.body.rememberMe
    ? REMEMBERED_SESSION_MS
    : STANDARD_SESSION_MS;
  await saveSession(req);
  res.json({ user: { id: String(user.id), fullName: user.full_name, email: user.email } });
}

async function currentUser(req, res) {
  if (!req.session.userId) {
    res.json({ user: null });
    return;
  }

  const user = await getUserById(req.session.userId);
  if (!user) {
    await destroySession(req);
    res.clearCookie('formfield.sid', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });
    res.json({ user: null });
    return;
  }

  res.json({ user });
}

async function logout(req, res) {
  await destroySession(req);
  res.clearCookie('formfield.sid', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
  res.json({ message: 'You have been signed out.' });
}

module.exports = { currentUser, login, logout, register };

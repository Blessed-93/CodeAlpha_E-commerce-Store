const HttpError = require('../errors/http-error');
const {
  authenticateUser,
  createPasswordReset,
  getUserById,
  invalidatePasswordResetToken,
  registerUser,
  resetUserPassword
} = require('../services/auth-service');
const {
  getPasswordResetEmailConfig,
  sendPasswordResetEmail
} = require('../services/email-service');
const { destroySession, regenerateSession, saveSession } = require('../utils/session');

const REMEMBERED_SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const STANDARD_SESSION_MS = 2 * 60 * 60 * 1000;
const PASSWORD_RESET_MIN_RESPONSE_MS = 200;
const PASSWORD_RESET_REQUEST_MESSAGE =
  'If an account exists for that email address, password reset instructions will be sent.';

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
  res.json({
    user: {
      id: String(user.id),
      fullName: user.full_name,
      email: user.email,
      role: user.role
    }
  });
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

async function requestPasswordReset(req, res) {
  const requestStartedAt = Date.now();
  let emailConfig;
  try {
    emailConfig = getPasswordResetEmailConfig();
  } catch (error) {
    if (error.code === 'EMAIL_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'Password reset email is not configured. Please contact store support.'
      });
      return;
    }
    throw error;
  }

  const reset = await createPasswordReset(req.body.email);
  if (reset) {
    // Send after the generic response so SMTP timing cannot disclose account existence.
    setImmediate(async () => {
      try {
        await sendPasswordResetEmail(emailConfig, reset.email, reset.token);
      } catch (error) {
        console.error(
          'Password-reset email delivery failed:',
          typeof error.code === 'string' ? error.code : error.name
        );
        try {
          await invalidatePasswordResetToken(reset.token);
        } catch (invalidationError) {
          console.error(
            'Unable to invalidate an undelivered password-reset token:',
            typeof invalidationError.code === 'string'
              ? invalidationError.code
              : invalidationError.name
          );
        }
      }
    });
  }

  const remainingDelay = PASSWORD_RESET_MIN_RESPONSE_MS - (Date.now() - requestStartedAt);
  if (remainingDelay > 0) {
    await new Promise((resolve) => setTimeout(resolve, remainingDelay));
  }
  res.status(202).json({ message: PASSWORD_RESET_REQUEST_MESSAGE });
}

async function completePasswordReset(req, res) {
  await resetUserPassword({
    token: req.body.token,
    newPassword: req.body.password
  });
  res.json({ message: 'Your password has been reset. You can now sign in.' });
}

module.exports = {
  completePasswordReset,
  currentUser,
  login,
  logout,
  register,
  requestPasswordReset
};

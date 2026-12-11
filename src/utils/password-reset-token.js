const crypto = require('node:crypto');

const PASSWORD_RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function createPasswordResetToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashPasswordResetToken(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

function isValidPasswordResetToken(token) {
  return typeof token === 'string' && PASSWORD_RESET_TOKEN_PATTERN.test(token);
}

module.exports = {
  createPasswordResetToken,
  hashPasswordResetToken,
  isValidPasswordResetToken
};

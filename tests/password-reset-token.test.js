const assert = require('node:assert/strict');
const test = require('node:test');
const {
  createPasswordResetToken,
  hashPasswordResetToken,
  isValidPasswordResetToken
} = require('../src/utils/password-reset-token');

test('reset tokens are random 256-bit base64url values and only their hash is stored', () => {
  const first = createPasswordResetToken();
  const second = createPasswordResetToken();

  assert.match(first, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(Buffer.from(first, 'base64url').length, 32);
  assert.notEqual(first, second);
  assert.notEqual(hashPasswordResetToken(first), first);
  assert.match(hashPasswordResetToken(first), /^[a-f0-9]{64}$/);
  assert.equal(hashPasswordResetToken(first), hashPasswordResetToken(first));
});

test('reset token validation rejects malformed values', () => {
  assert.equal(isValidPasswordResetToken(createPasswordResetToken()), true);
  assert.equal(isValidPasswordResetToken(''), false);
  assert.equal(isValidPasswordResetToken('x'.repeat(42)), false);
  assert.equal(isValidPasswordResetToken('x'.repeat(44)), false);
  assert.equal(isValidPasswordResetToken('x'.repeat(42) + '!'), false);
  assert.equal(isValidPasswordResetToken(null), false);
});

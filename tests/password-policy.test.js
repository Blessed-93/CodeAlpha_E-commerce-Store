const assert = require('node:assert/strict');
const test = require('node:test');
const { isStrongPassword } = require('../src/validators/password');

test('password policy accepts long passwords with varied character types', () => {
  assert.equal(isStrongPassword('LongPhrase123!'), true);
});

test('password policy rejects short, simple, and over-limit passwords', () => {
  assert.equal(isStrongPassword('simple123'), false);
  assert.equal(isStrongPassword('longpassword123'), false);
  assert.equal(isStrongPassword('Aa1!'.repeat(19)), false);
});

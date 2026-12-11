const assert = require('node:assert/strict');
const test = require('node:test');
const { MAX_ORDER_TOTAL_CENTS, fromCents, toCents } = require('../src/services/money');

test('money conversion preserves exact cents', () => {
  assert.equal(toCents('24.00'), 2400n);
  assert.equal(toCents('0.5'), 50n);
  assert.equal(fromCents(2465n), '24.65');
});

test('money conversion rejects precision beyond the database scale', () => {
  assert.throws(() => toCents('1.005'), /invalid product price/);
  assert.throws(() => toCents('-1.00'), /invalid product price/);
});

test('order amount ceiling matches NUMERIC(12, 2)', () => {
  assert.equal(fromCents(MAX_ORDER_TOTAL_CENTS), '9999999999.99');
});

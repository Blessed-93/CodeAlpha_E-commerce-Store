const MAX_ORDER_TOTAL_CENTS = 999999999999n;

function toCents(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) {
    throw new Error('Database returned an invalid product price.');
  }

  return BigInt(match[1]) * 100n + BigInt((match[2] || '').padEnd(2, '0'));
}

function fromCents(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

module.exports = { MAX_ORDER_TOTAL_CENTS, fromCents, toCents };

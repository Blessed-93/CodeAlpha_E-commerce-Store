process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const pool = require('../src/config/database');
const HttpError = require('../src/errors/http-error');
const requireAdmin = require('../src/middleware/require-admin');

after(() => pool.end());

test('admin authorization rejects guests without querying the database', async () => {
  const originalQuery = pool.query;
  let queried = false;
  pool.query = async () => {
    queried = true;
    return { rows: [] };
  };

  let error;
  try {
    await requireAdmin({ session: {} }, {}, (nextError) => { error = nextError; });
  } finally {
    pool.query = originalQuery;
  }

  assert.equal(error.statusCode, 401);
  assert.equal(queried, false);
});

test('admin authorization denies customers and accepts database-assigned admins', async () => {
  const originalQuery = pool.query;
  let role = 'customer';
  pool.query = async (query, values) => {
    assert.match(query, /SELECT role FROM users WHERE id = \$1/);
    assert.deepEqual(values, ['42']);
    return { rows: [{ role }] };
  };

  const req = { session: { userId: '42' } };
  let error;
  try {
    await requireAdmin(req, {}, (nextError) => { error = nextError; });
    assert.equal(error instanceof HttpError, true);
    assert.equal(error.statusCode, 403);

    role = 'admin';
    error = undefined;
    await requireAdmin(req, {}, (nextError) => { error = nextError; });
  } finally {
    pool.query = originalQuery;
  }

  assert.equal(error, undefined);
  assert.equal(req.authenticatedUserId, '42');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const requirePageAuth = require('../src/middleware/require-page-auth');

test('page authentication redirects guests to login and preserves their destination', () => {
  const req = {
    session: {},
    originalUrl: '/order.html?reference=FF-ABC123'
  };
  const response = {
    headers: {},
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    redirect(location) {
      this.location = location;
    }
  };

  requirePageAuth(req, response, () => assert.fail('Guests must be redirected.'));

  assert.equal(response.location, '/login.html?returnTo=%2Forder.html%3Freference%3DFF-ABC123');
  assert.equal(response.headers['Cache-Control'], 'no-store');
});

test('page authentication allows a session with a valid user ID', () => {
  let continued = false;
  requirePageAuth(
    { session: { userId: '42' }, originalUrl: '/account.html' },
    {},
    () => { continued = true; }
  );

  assert.equal(continued, true);
});

test('page authentication rejects malformed session user IDs', () => {
  const response = {
    headers: {},
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    redirect(location) {
      this.location = location;
    }
  };
  requirePageAuth(
    { session: { userId: '42/../admin' }, originalUrl: '/account.html' },
    response,
    () => assert.fail('Malformed user IDs must be rejected.')
  );

  assert.equal(response.location, '/login.html?returnTo=%2Faccount.html');
});

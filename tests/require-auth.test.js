const assert = require('node:assert/strict');
const test = require('node:test');
const requireAuth = require('../src/middleware/require-auth');

function runMiddleware(request) {
  let forwardedError;
  requireAuth(request, {}, (error) => {
    forwardedError = error;
  });
  return forwardedError;
}

test('order authorization rejects requests without an authenticated session', () => {
  const error = runMiddleware({ body: { userId: 12 } });

  assert.equal(error.statusCode, 401);
});

test('order authorization takes the user ID from the session, not the request body', () => {
  const request = {
    body: { userId: 99 },
    session: { userId: 12 }
  };

  assert.equal(runMiddleware(request), undefined);
  assert.equal(request.authenticatedUserId, '12');
});

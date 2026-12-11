const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const pool = require('./database');

const sessionSecret = process.env.SESSION_SECRET;
const exampleSecret = 'replace-this-with-a-random-secret-at-least-32-characters-long';
if (
  !sessionSecret ||
  Buffer.byteLength(sessionSecret) < 32 ||
  sessionSecret === exampleSecret
) {
  throw new Error('Set a unique SESSION_SECRET of at least 32 bytes in your .env file.');
}

const isProduction = process.env.NODE_ENV === 'production';
const PgSessionStore = connectPgSimple(session);

module.exports = session({
  name: 'formfield.sid',
  store: new PgSessionStore({
    pool,
    tableName: 'user_sessions'
  }),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000
  }
});

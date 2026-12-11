const assert = require('node:assert/strict');
const test = require('node:test');
const { getPasswordResetEmailConfig } = require('../src/services/email-service');

const smtpEnvironment = {
  APP_BASE_URL: 'https://store.example',
  NODE_ENV: 'production',
  SMTP_HOST: 'smtp.example',
  SMTP_PORT: '587',
  SMTP_SECURE: 'false',
  SMTP_USER: 'mailer',
  SMTP_PASSWORD: 'secret',
  SMTP_FROM: 'Form & Field <orders@example>'
};

test('SMTP settings produce a TLS-enabled authenticated transport config', () => {
  const config = getPasswordResetEmailConfig(smtpEnvironment);

  assert.equal(config.appBaseUrl.origin, 'https://store.example');
  assert.equal(config.from, smtpEnvironment.SMTP_FROM);
  assert.deepEqual(config.smtp, {
    host: 'smtp.example',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: 'mailer', pass: 'secret' }
  });
});

test('password reset email configuration rejects missing or unsafe production settings', () => {
  assert.throws(
    () => getPasswordResetEmailConfig({}),
    (error) => error.code === 'EMAIL_NOT_CONFIGURED'
  );
  assert.throws(
    () => getPasswordResetEmailConfig({ ...smtpEnvironment, SMTP_PASSWORD: '' }),
    (error) => error.code === 'EMAIL_NOT_CONFIGURED'
  );
  assert.throws(
    () => getPasswordResetEmailConfig({ ...smtpEnvironment, APP_BASE_URL: 'http://store.example' }),
    (error) => error.code === 'EMAIL_NOT_CONFIGURED'
  );
});

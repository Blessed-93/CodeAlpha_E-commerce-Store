const assert = require('node:assert/strict');
const test = require('node:test');
const nodemailer = require('nodemailer');
const {
  getContactEmailConfig,
  getPasswordResetEmailConfig,
  sendContactEmail
} = require('../src/services/email-service');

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

test('contact email configuration uses a fixed recipient and shared SMTP transport', () => {
  const config = getContactEmailConfig({
    ...smtpEnvironment,
    CONTACT_EMAIL: 'laurablessed244@gmail.com'
  });

  assert.equal(config.to, 'laurablessed244@gmail.com');
  assert.equal(config.from, smtpEnvironment.SMTP_FROM);
  assert.deepEqual(config.smtp, getPasswordResetEmailConfig(smtpEnvironment).smtp);
  assert.throws(
    () => getContactEmailConfig(smtpEnvironment),
    (error) => error.code === 'EMAIL_NOT_CONFIGURED'
  );
});

test('contact email uses the store inbox and the customer address only as reply-to', async () => {
  const createTransport = nodemailer.createTransport;
  let sentMessage;
  nodemailer.createTransport = () => ({
    sendMail: async (message) => {
      sentMessage = message;
    }
  });

  try {
    await sendContactEmail(
      { from: 'Store <store@example.com>', to: 'support@example.com', smtp: {} },
      { fullName: 'Customer Name', email: 'customer@example.com', message: 'A question about a product.' }
    );
  } finally {
    nodemailer.createTransport = createTransport;
  }

  assert.equal(sentMessage.to, 'support@example.com');
  assert.equal(sentMessage.replyTo, 'customer@example.com');
  assert.equal(sentMessage.subject, 'New message from the store contact form');
  assert.match(sentMessage.text, /Customer Name/);
  assert.match(sentMessage.text, /A question about a product\./);
});

const nodemailer = require('nodemailer');

function configurationError() {
  const error = new Error('SMTP email settings are missing or invalid.');
  error.code = 'EMAIL_NOT_CONFIGURED';
  return error;
}

function getSmtpConfig(env) {
  const host = env.SMTP_HOST?.trim();
  const from = env.SMTP_FROM?.trim();
  const port = Number(env.SMTP_PORT);
  const secureValue = env.SMTP_SECURE?.trim().toLowerCase();
  const username = env.SMTP_USER?.trim();
  const password = env.SMTP_PASSWORD;
  const validSecureValue = secureValue === 'true' || secureValue === 'false';
  const hasUsername = Boolean(username);
  const hasPassword = Boolean(password);

  if (
    !host
    || !from
    || !Number.isInteger(port)
    || port < 1
    || port > 65535
    || !validSecureValue
    || hasUsername !== hasPassword
  ) {
    throw configurationError();
  }

  return {
    from,
    smtp: {
      host,
      port,
      secure: secureValue === 'true',
      requireTLS: secureValue !== 'true',
      ...(hasUsername ? { auth: { user: username, pass: password } } : {})
    }
  };
}

function getPasswordResetEmailConfig(env = process.env) {
  const smtpConfig = getSmtpConfig(env);
  let baseUrl;
  try {
    baseUrl = new URL(env.APP_BASE_URL);
  } catch {
    throw configurationError();
  }

  if (
    !['http:', 'https:'].includes(baseUrl.protocol)
    || baseUrl.username
    || baseUrl.password
    || (env.NODE_ENV === 'production' && baseUrl.protocol !== 'https:')
  ) {
    throw configurationError();
  }

  return {
    ...smtpConfig,
    appBaseUrl: baseUrl,
  };
}

function getContactEmailConfig(env = process.env) {
  const to = env.CONTACT_EMAIL?.trim();
  if (!to) {
    throw configurationError();
  }

  return { ...getSmtpConfig(env), to };
}

async function sendPasswordResetEmail(config, email, token) {
  const resetUrl = new URL('/reset-password.html', config.appBaseUrl);
  resetUrl.searchParams.set('token', token);

  const transporter = nodemailer.createTransport(config.smtp);
  await transporter.sendMail({
    from: config.from,
    to: email,
    subject: 'Reset your Form & Field password',
    text: [
      'We received a request to reset the password for your Form & Field account.',
      '',
      `Use this one-time link within 30 minutes: ${resetUrl.toString()}`,
      '',
      'If you did not request a password reset, you can ignore this email.'
    ].join('\n')
  });
}

async function sendContactEmail(config, { fullName, email, message }) {
  const transporter = nodemailer.createTransport(config.smtp);
  await transporter.sendMail({
    from: config.from,
    to: config.to,
    replyTo: email,
    subject: 'New message from the store contact form',
    text: [`Name: ${fullName}`, `Email: ${email}`, '', message].join('\n')
  });
}

module.exports = {
  getContactEmailConfig,
  getPasswordResetEmailConfig,
  sendContactEmail,
  sendPasswordResetEmail
};

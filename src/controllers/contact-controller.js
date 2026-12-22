const {
  getContactEmailConfig,
  sendContactEmail
} = require('../services/email-service');

async function submitContactMessage(req, res) {
  let emailConfig;
  try {
    emailConfig = getContactEmailConfig();
  } catch (error) {
    if (error.code === 'EMAIL_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'The contact form is not configured yet. Please use the email address shown on this page.'
      });
      return;
    }
    throw error;
  }

  await sendContactEmail(emailConfig, {
    fullName: req.body.fullName,
    email: req.body.email,
    message: req.body.message
  });
  res.status(202).json({ message: 'Your message has been sent. We will be in touch soon.' });
}

module.exports = { submitContactMessage };

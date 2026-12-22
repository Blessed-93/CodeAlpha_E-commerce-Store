const express = require('express');
const { body } = require('express-validator');
const { submitContactMessage } = require('../controllers/contact-controller');
const { contactLimiter } = require('../middleware/rate-limiters');
const validateRequest = require('../middleware/validate-request');

const router = express.Router();

router.post(
  '/',
  contactLimiter,
  body('fullName')
    .isString().withMessage('Your name is required.')
    .bail().trim().notEmpty().isLength({ max: 120 }),
  body('email')
    .isEmail().withMessage('Enter a valid email address.')
    .bail().trim().isLength({ max: 254 }),
  body('message')
    .isString().withMessage('A message is required.')
    .bail().trim().isLength({ min: 10, max: 4000 })
    .withMessage('Your message must be between 10 and 4000 characters.'),
  validateRequest,
  submitContactMessage
);

module.exports = router;

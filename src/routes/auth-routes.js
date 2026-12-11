const express = require('express');
const { body } = require('express-validator');
const { currentUser, login, logout, register } = require('../controllers/auth-controller');
const { loginLimiter, registrationLimiter } = require('../middleware/rate-limiters');
const validateRequest = require('../middleware/validate-request');
const { isStrongPassword } = require('../validators/password');

const router = express.Router();

const registrationValidators = [
  body('fullName')
    .isString().withMessage('Full name is required.')
    .bail().trim().notEmpty().isLength({ max: 120 }),
  body('email')
    .isEmail().withMessage('Enter a valid email address.')
    .bail().normalizeEmail(),
  body('phone')
    .isString().withMessage('Phone number is required.')
    .bail().trim().isLength({ min: 7, max: 32 })
    .matches(/^[0-9+().\-\s]+$/).withMessage('Phone number contains invalid characters.'),
  body('password')
    .isString().withMessage('Password is required.')
    .bail().custom(isStrongPassword)
    .withMessage('Use at least 12 characters, at least 3 character types, and no more than 72 UTF-8 bytes.'),
  body('confirmPassword')
    .isString().withMessage('Please confirm your password.')
    .bail().custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.')
];

const loginValidators = [
  body('email').isEmail().withMessage('Enter a valid email address.').bail().normalizeEmail(),
  body('password').isString().withMessage('Password is required.').bail().notEmpty(),
  body('rememberMe')
    .optional()
    .isBoolean().withMessage('Remember me must be true or false.')
    .bail().toBoolean()
];

router.post('/register', registrationLimiter, registrationValidators, validateRequest, register);
router.post('/login', loginLimiter, loginValidators, validateRequest, login);
router.get('/me', currentUser);
router.post('/logout', logout);

module.exports = router;

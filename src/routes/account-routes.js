const express = require('express');
const { body, param } = require('express-validator');
const {
  cancelOrder,
  getOrderHistory,
  getProfile,
  updatePassword,
  updateProfile
} = require('../controllers/account-controller');
const requireAuth = require('../middleware/require-auth');
const validateRequest = require('../middleware/validate-request');
const { isStrongPassword } = require('../validators/password');

const router = express.Router();

router.use(requireAuth);
router.get('/', getProfile);
router.get('/orders', getOrderHistory);
router.patch(
  '/orders/:reference/cancel',
  param('reference').matches(/^FF-[A-F0-9]{24}$/i).withMessage('Invalid order reference.'),
  validateRequest,
  cancelOrder
);
router.patch(
  '/',
  body('fullName')
    .isString().withMessage('Full name is required.')
    .bail().trim().notEmpty().isLength({ max: 120 }),
  body('phone')
    .isString().withMessage('Phone number is required.')
    .bail().trim().isLength({ min: 7, max: 32 })
    .matches(/^[0-9+().\-\s]+$/).withMessage('Phone number contains invalid characters.'),
  validateRequest,
  updateProfile
);
router.patch(
  '/password',
  body('currentPassword').isString().withMessage('Current password is required.').bail().notEmpty(),
  body('newPassword')
    .isString().withMessage('New password is required.')
    .bail().custom(isStrongPassword)
    .withMessage('Use at least 12 characters, at least 3 character types, and no more than 72 UTF-8 bytes.'),
  body('confirmPassword')
    .isString().withMessage('Please confirm your new password.')
    .bail().custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match.'),
  validateRequest,
  updatePassword
);

module.exports = router;

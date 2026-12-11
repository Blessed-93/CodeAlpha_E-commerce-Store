const express = require('express');
const { body, param } = require('express-validator');
const { getOrder, placeOrder } = require('../controllers/order-controller');
const requireAuth = require('../middleware/require-auth');
const validateRequest = require('../middleware/validate-request');

const router = express.Router();

const customerValidators = [
  body('customer').isObject().withMessage('Customer details are required.'),
  body('customer.fullName')
    .isString().withMessage('Full name is required.')
    .bail().trim().notEmpty().isLength({ max: 120 }),
  body('customer.email')
    .isEmail().withMessage('A valid email address is required.')
    .bail().normalizeEmail(),
  body('customer.phone')
    .isString().withMessage('Phone number is required.')
    .bail().trim().isLength({ min: 7, max: 32 })
    .matches(/^[0-9+().\-\s]+$/).withMessage('Phone number contains invalid characters.'),
  body('customer.deliveryAddress')
    .isString().withMessage('Delivery address is required.')
    .bail().trim().notEmpty().isLength({ max: 1000 }),
  body('customer.notes')
    .optional({ nullable: true })
    .isString().withMessage('Order notes must be text.')
    .bail().trim().isLength({ max: 1000 }),
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('An order must contain between 1 and 50 product lines.'),
  body('items.*.productId')
    .isInt({ min: 1, max: Number.MAX_SAFE_INTEGER })
    .withMessage('Each product ID must be a positive integer.')
    .bail().toInt(),
  body('items.*.quantity')
    .isInt({ min: 1, max: 2147483647 })
    .withMessage('Each product quantity must be a positive integer.')
    .bail().toInt()
];

router.post('/', requireAuth, customerValidators, validateRequest, placeOrder);
router.get(
  '/:reference',
  requireAuth,
  param('reference').matches(/^FF-[A-F0-9]{24}$/i).withMessage('Invalid order reference.'),
  validateRequest,
  getOrder
);

module.exports = router;

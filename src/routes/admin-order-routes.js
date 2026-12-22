const express = require('express');
const { body, param } = require('express-validator');
const {
  getOrder,
  listOrders,
  updateOrderStatus
} = require('../controllers/admin-order-controller');
const requireAdmin = require('../middleware/require-admin');
const validateRequest = require('../middleware/validate-request');

const router = express.Router();
const validOrderReference = param('reference').matches(/^FF-[A-F0-9]{24}$/i)
  .withMessage('Invalid order reference.');

router.use(requireAdmin);
router.get('/orders', listOrders);
router.get('/orders/:reference', validOrderReference, validateRequest, getOrder);
router.patch(
  '/orders/:reference/status',
  validOrderReference,
  body('status')
    .isIn(['pending', 'processing', 'completed', 'cancelled'])
    .withMessage('Invalid order status.'),
  validateRequest,
  updateOrderStatus
);

module.exports = router;

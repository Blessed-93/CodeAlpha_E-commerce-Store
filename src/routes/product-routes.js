const express = require('express');
const { param } = require('express-validator');
const {
  getProduct,
  listProducts
} = require('../controllers/product-controller');
const validateRequest = require('../middleware/validate-request');

const router = express.Router();

router.get('/', listProducts);
router.get(
  '/:id',
  param('id').isInt({ min: 1, max: Number.MAX_SAFE_INTEGER }).toInt(),
  validateRequest,
  getProduct
);

module.exports = router;

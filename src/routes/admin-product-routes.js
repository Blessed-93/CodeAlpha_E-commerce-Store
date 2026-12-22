const express = require('express');
const { body, param } = require('express-validator');
const {
  addProduct,
  editProduct,
  listProducts,
  removeProduct
} = require('../controllers/admin-product-controller');
const requireAdmin = require('../middleware/require-admin');
const validateRequest = require('../middleware/validate-request');

const router = express.Router();

const productValidators = [
  body('name')
    .isString().withMessage('Product name is required.')
    .bail().trim().notEmpty().isLength({ max: 160 }),
  body('description')
    .isString().withMessage('Product description is required.')
    .bail().trim().notEmpty().isLength({ max: 5000 }),
  body('shortDescription')
    .isString().withMessage('Short description is required.')
    .bail().trim().notEmpty().isLength({ max: 240 }),
  body('price')
    .isString().withMessage('Price must be a decimal amount.')
    .bail().matches(/^\d{1,8}(?:\.\d{1,2})?$/)
    .withMessage('Price must be between 0 and 99999999.99 with at most two decimal places.'),
  body('imageUrl')
    .isString().withMessage('An HTTPS image URL is required.')
    .bail().trim().isLength({ max: 2048 })
    .bail()
    .custom((value) => {
      try {
        const url = new URL(value);
        return url.protocol === 'https:'
          && url.hostname === 'images.unsplash.com'
          && !url.username
          && !url.password;
      } catch {
        return false;
      }
    })
    .withMessage('Use a secure images.unsplash.com image URL.'),
  body('category')
    .isString().withMessage('Category is required.')
    .bail().trim().notEmpty().isLength({ max: 80 }),
  body('stockQuantity')
    .isInt({ min: 0, max: 2147483647 })
    .withMessage('Stock must be a non-negative whole number.')
    .bail().toInt()
];

router.use(requireAdmin);
router.get('/products', listProducts);
router.post('/products', productValidators, validateRequest, addProduct);
router.put(
  '/products/:id',
  param('id')
    .isInt({ min: 1, max: Number.MAX_SAFE_INTEGER })
    .withMessage('Invalid product ID.')
    .bail().toInt(),
  productValidators,
  validateRequest,
  editProduct
);
router.delete(
  '/products/:id',
  param('id')
    .isInt({ min: 1, max: Number.MAX_SAFE_INTEGER })
    .withMessage('Invalid product ID.')
    .bail().toInt(),
  validateRequest,
  removeProduct
);

module.exports = router;

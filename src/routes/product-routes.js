const express = require('express');
const { body, param } = require('express-validator');
const {
  getProduct,
  listProducts
} = require('../controllers/product-controller');
const {
  getReviews,
  postReview
} = require('../controllers/product-review-controller');
const requireAuth = require('../middleware/require-auth');
const validateRequest = require('../middleware/validate-request');

const router = express.Router();

router.get('/', listProducts);
router.get(
  '/:id',
  param('id').isInt({ min: 1, max: Number.MAX_SAFE_INTEGER }).toInt(),
  validateRequest,
  getProduct
);
router.get(
  '/:id/reviews',
  param('id').isInt({ min: 1, max: Number.MAX_SAFE_INTEGER }).toInt(),
  validateRequest,
  getReviews
);
router.post(
  '/:id/reviews',
  requireAuth,
  param('id').isInt({ min: 1, max: Number.MAX_SAFE_INTEGER }).toInt(),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Choose a rating from 1 to 5.')
    .bail().toInt(),
  body('reviewText')
    .isString().withMessage('Write a review before submitting.')
    .bail().trim().isLength({ min: 10, max: 2000 })
    .withMessage('Reviews must be between 10 and 2,000 characters.'),
  validateRequest,
  postReview
);

module.exports = router;

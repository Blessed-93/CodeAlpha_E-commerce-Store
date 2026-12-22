const {
  createProductReview,
  listProductReviews
} = require('../services/product-review-service');

function getOptionalUserId(req) {
  const userId = String(req.session?.userId ?? '');
  return /^[1-9]\d{0,18}$/.test(userId) ? userId : null;
}

async function getReviews(req, res) {
  const reviews = await listProductReviews(
    req.params.id,
    getOptionalUserId(req)
  );
  res.json(reviews);
}

async function postReview(req, res) {
  const review = await createProductReview({
    productId: req.params.id,
    userId: req.authenticatedUserId,
    rating: req.body.rating,
    reviewText: req.body.reviewText
  });
  res.status(201).json({ review });
}

module.exports = { getReviews, postReview };

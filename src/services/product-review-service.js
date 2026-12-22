const pool = require('../config/database');
const HttpError = require('../errors/http-error');

async function listProductReviews(productId, userId) {
  const productResult = await pool.query(
    'SELECT 1 FROM products WHERE id = $1',
    [productId]
  );
  if (productResult.rowCount === 0) {
    throw new HttpError(404, 'Product not found.');
  }

  const [summaryResult, reviewsResult] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS review_count,
              COALESCE(AVG(rating), 0)::numeric(4, 2) AS average_rating
       FROM product_reviews
       WHERE product_id = $1`,
      [productId]
    ),
    pool.query(
      `SELECT rating, review_text, created_at
       FROM product_reviews
       WHERE product_id = $1
       ORDER BY created_at DESC, id DESC`,
      [productId]
    )
  ]);

  let canReview = false;
  let hasReviewed = false;
  if (userId) {
    const eligibilityResult = await pool.query(
      `SELECT
         EXISTS (
           SELECT 1
           FROM order_items oi
           JOIN orders o ON o.id = oi.order_id
           WHERE oi.product_id = $1
             AND o.user_id = $2
             AND o.order_status = 'completed'
         ) AS verified_purchase,
         EXISTS (
           SELECT 1
           FROM product_reviews
           WHERE product_id = $1 AND user_id = $2
         ) AS has_reviewed`,
      [productId, userId]
    );
    canReview = eligibilityResult.rows[0].verified_purchase
      && !eligibilityResult.rows[0].has_reviewed;
    hasReviewed = eligibilityResult.rows[0].has_reviewed;
  }

  return {
    reviewCount: summaryResult.rows[0].review_count,
    averageRating: Number(summaryResult.rows[0].average_rating),
    reviews: reviewsResult.rows.map((review) => ({
      rating: review.rating,
      reviewText: review.review_text,
      createdAt: review.created_at
    })),
    canReview,
    hasReviewed,
    isSignedIn: Boolean(userId)
  };
}

async function createProductReview({ productId, userId, rating, reviewText }) {
  const productResult = await pool.query(
    'SELECT 1 FROM products WHERE id = $1',
    [productId]
  );
  if (productResult.rowCount === 0) {
    throw new HttpError(404, 'Product not found.');
  }

  const purchaseResult = await pool.query(
    `SELECT o.id
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
       AND oi.product_id = $2
       AND o.order_status = 'completed'
     ORDER BY o.created_at DESC
     LIMIT 1`,
    [userId, productId]
  );
  if (purchaseResult.rowCount === 0) {
    throw new HttpError(422, 'Only customers who completed an order for this product can leave a review.');
  }

  const result = await pool.query(
    `INSERT INTO product_reviews
      (product_id, user_id, order_id, rating, review_text)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (product_id, user_id) DO NOTHING
     RETURNING rating, review_text, created_at`,
    [productId, userId, purchaseResult.rows[0].id, rating, reviewText]
  );
  if (result.rowCount === 0) {
    throw new HttpError(409, 'You have already reviewed this product.');
  }

  const review = result.rows[0];
  return {
    rating: review.rating,
    reviewText: review.review_text,
    createdAt: review.created_at
  };
}

module.exports = { createProductReview, listProductReviews };

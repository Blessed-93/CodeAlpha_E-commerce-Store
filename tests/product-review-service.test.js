process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const pool = require('../src/config/database');
const HttpError = require('../src/errors/http-error');
const {
  createProductReview,
  listProductReviews
} = require('../src/services/product-review-service');

after(() => pool.end());

test('customers cannot review products they have not ordered', async () => {
  const originalQuery = pool.query;
  let purchaseQueryReached = false;
  pool.query = async (query) => {
    if (query.includes('SELECT 1 FROM products')) {
      return { rowCount: 1 };
    }
    purchaseQueryReached = true;
    assert.match(query, /JOIN order_items/);
    assert.match(query, /order_status = 'completed'/);
    return { rowCount: 0, rows: [] };
  };

  try {
    await assert.rejects(
      createProductReview({
        productId: 7,
        userId: '23',
        rating: 5,
        reviewText: 'A useful product for everyday use.'
      }),
      (error) => error instanceof HttpError
        && error.statusCode === 422
        && error.message === 'Only customers who completed an order for this product can leave a review.'
    );
    assert.equal(purchaseQueryReached, true);
  } finally {
    pool.query = originalQuery;
  }
});

test('verified customers can submit one review per product', async () => {
  const originalQuery = pool.query;
  const review = {
    rating: 4,
    review_text: 'A useful product for everyday use.',
    created_at: new Date('2026-12-22T10:00:00.000Z')
  };
  const calls = [];
  pool.query = async (query, values) => {
    calls.push({ query, values });
    if (query.includes('SELECT 1 FROM products')) {
      return { rowCount: 1 };
    }
    if (query.includes('JOIN order_items')) {
      return { rowCount: 1, rows: [{ id: '44' }] };
    }
    return { rowCount: 1, rows: [review] };
  };

  try {
    const result = await createProductReview({
      productId: 7,
      userId: '23',
      rating: 4,
      reviewText: review.review_text
    });

    assert.deepEqual(result, {
      rating: 4,
      reviewText: review.review_text,
      createdAt: review.created_at
    });
    assert.deepEqual(calls[2].values, [7, '23', '44', 4, review.review_text]);
    assert.match(calls[2].query, /ON CONFLICT \(product_id, user_id\) DO NOTHING/);
  } finally {
    pool.query = originalQuery;
  }
});

test('review listing returns summary and verified-buyer access state', async () => {
  const originalQuery = pool.query;
  const reviewDate = new Date('2026-12-22T10:00:00.000Z');
  pool.query = async (query) => {
    if (query.includes('SELECT 1 FROM products')) {
      return { rowCount: 1 };
    }
    if (query.includes('review_count')) {
      return { rows: [{ review_count: 1, average_rating: '4.00' }] };
    }
    if (query.includes('verified_purchase')) {
      return { rows: [{ verified_purchase: true, has_reviewed: false }] };
    }
    return {
      rows: [{
        rating: 4,
        review_text: 'A useful product for everyday use.',
        created_at: reviewDate
      }]
    };
  };

  try {
    const result = await listProductReviews(7, '23');
    assert.equal(result.reviewCount, 1);
    assert.equal(result.averageRating, 4);
    assert.equal(result.canReview, true);
    assert.equal(result.hasReviewed, false);
    assert.equal(result.isSignedIn, true);
    assert.equal(result.reviews[0].createdAt, reviewDate);
  } finally {
    pool.query = originalQuery;
  }
});

test('a second review by the same customer is rejected', async () => {
  const originalQuery = pool.query;
  pool.query = async (query) => {
    if (query.includes('SELECT 1 FROM products')) {
      return { rowCount: 1 };
    }
    if (query.includes('JOIN order_items')) {
      return { rowCount: 1, rows: [{ id: '44' }] };
    }
    return { rowCount: 0, rows: [] };
  };

  try {
    await assert.rejects(
      createProductReview({
        productId: 7,
        userId: '23',
        rating: 5,
        reviewText: 'A useful product for everyday use.'
      }),
      (error) => error instanceof HttpError
        && error.statusCode === 409
        && error.message === 'You have already reviewed this product.'
    );
  } finally {
    pool.query = originalQuery;
  }
});

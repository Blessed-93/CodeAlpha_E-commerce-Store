process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const pool = require('../src/config/database');
const { listProducts } = require('../src/controllers/product-controller');

after(() => pool.end());

test('product listing includes stock and review summary values', async () => {
  const originalQuery = pool.query;
  const product = {
    id: '4',
    name: 'Studio Over-Ear Headphones',
    description: 'Comfort-first headphones.',
    short_description: 'Comfort-first headphones for focused listening.',
    price: '16800.00',
    image_url: 'https://images.unsplash.com/example',
    category: 'Technology',
    stock_quantity: 7,
    average_rating: '4.50',
    review_count: 2
  };
  let responseBody;
  pool.query = async (query) => {
    assert.match(query, /LEFT JOIN product_reviews/);
    assert.match(query, /COUNT\(pr\.id\)::int AS review_count/);
    return { rows: [product] };
  };

  try {
    await listProducts({}, {
      json: (payload) => {
        responseBody = payload;
      }
    });

    assert.equal(responseBody[0].stock_quantity, 7);
    assert.equal(responseBody[0].average_rating, 4.5);
    assert.equal(responseBody[0].review_count, 2);
  } finally {
    pool.query = originalQuery;
  }
});

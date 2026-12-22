process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const pool = require('../src/config/database');
const {
  listCategories,
  listProducts
} = require('../src/controllers/product-controller');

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

    test('category listing includes browse categories without products and custom categories', async () => {
      const originalQuery = pool.query;
      let responseBody;
      pool.query = async (query) => {
        assert.match(query, /SELECT DISTINCT category FROM products/);
        return { rows: [{ category: 'Collectibles' }, { category: 'Kitchen' }] };
      };

      try {
        await listCategories({}, {
          json: (payload) => {
            responseBody = payload;
          }
        });

        assert.ok(responseBody.includes('Appliances'));
        assert.ok(responseBody.includes('Health & Beauty'));
        assert.ok(responseBody.includes('Fashion'));
        assert.ok(responseBody.includes('Gaming'));
        assert.ok(responseBody.includes('Baby Products'));
        assert.ok(responseBody.includes('Collectibles'));
        assert.equal(responseBody.filter((category) => category === 'Kitchen').length, 1);
        assert.deepEqual(responseBody, [...responseBody].sort((a, b) => a.localeCompare(b)));
      } finally {
        pool.query = originalQuery;
      }
    });

    assert.equal(responseBody[0].stock_quantity, 7);
    assert.equal(responseBody[0].average_rating, 4.5);
    assert.equal(responseBody[0].review_count, 2);
  } finally {
    pool.query = originalQuery;
  }
});

process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const pool = require('../src/config/database');
const HttpError = require('../src/errors/http-error');
const { deleteProduct } = require('../src/services/admin-product-service');

after(() => pool.end());

test('product deletion preserves products referenced by order history', async () => {
  const originalQuery = pool.query;
  const databaseError = new Error('Product is referenced by an order.');
  databaseError.code = '23001';
  databaseError.constraint = 'order_items_product_id_fkey';
  pool.query = async (query, values) => {
    assert.match(query, /^DELETE FROM products WHERE id = \$1$/);
    assert.deepEqual(values, [42]);
    throw databaseError;
  };

  try {
    await assert.rejects(
      deleteProduct(42),
      (error) => error instanceof HttpError
        && error.statusCode === 409
        && error.message === 'Products included in past orders cannot be deleted.'
    );
  } finally {
    pool.query = originalQuery;
  }
});

test('product deletion returns not found when no product was removed', async () => {
  const originalQuery = pool.query;
  pool.query = async () => ({ rowCount: 0 });

  try {
    await assert.rejects(
      deleteProduct(42),
      (error) => error instanceof HttpError
        && error.statusCode === 404
        && error.message === 'Product not found.'
    );
  } finally {
    pool.query = originalQuery;
  }
});

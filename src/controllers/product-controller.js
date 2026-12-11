const pool = require('../config/database');
const HttpError = require('../errors/http-error');

function serializeProduct(row) {
  const id = Number(row.id);
  const price = Number(row.price);
  if (!Number.isSafeInteger(id) || !Number.isFinite(price)) {
    throw new Error('Product values exceed supported API ranges.');
  }

  return {
    id,
    name: row.name,
    description: row.description,
    short_description: row.short_description,
    price,
    image_url: row.image_url,
    category: row.category,
    stock_quantity: row.stock_quantity
  };
}

async function listProducts(req, res) {
  const result = await pool.query(
    `SELECT id, name, description, short_description, price, image_url, category, stock_quantity
     FROM products
     ORDER BY id`
  );
  res.json(result.rows.map(serializeProduct));
}

async function getProduct(req, res) {
  const result = await pool.query(
    `SELECT id, name, description, short_description, price, image_url, category, stock_quantity
     FROM products
     WHERE id = $1`,
    [req.params.id]
  );

  if (result.rowCount === 0) {
    throw new HttpError(404, 'Product not found.');
  }

  res.json(serializeProduct(result.rows[0]));
}

async function listCategories(req, res) {
  const result = await pool.query(
    'SELECT DISTINCT category FROM products ORDER BY category'
  );
  res.json(result.rows.map((row) => row.category));
}

module.exports = { listProducts, getProduct, listCategories };

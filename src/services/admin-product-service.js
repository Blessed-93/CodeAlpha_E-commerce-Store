const pool = require('../config/database');
const HttpError = require('../errors/http-error');

function serializeProduct(row) {
  const id = Number(row.id);
  if (!Number.isSafeInteger(id)) {
    throw new Error('Product ID exceeds the supported API range.');
  }

  return {
    id,
    name: row.name,
    description: row.description,
    shortDescription: row.short_description,
    price: row.price,
    imageUrl: row.image_url,
    category: row.category,
    stockQuantity: row.stock_quantity
  };
}

const productFields = `
  id, name, description, short_description, price::text,
  image_url, category, stock_quantity
`;

async function listAdminProducts() {
  const result = await pool.query(
    `SELECT ${productFields}
     FROM products
     ORDER BY name, id`
  );
  return result.rows.map(serializeProduct);
}

async function createProduct(product) {
  const result = await pool.query(
    `INSERT INTO products
      (name, description, short_description, price, image_url, category, stock_quantity)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${productFields}`,
    [
      product.name,
      product.description,
      product.shortDescription,
      product.price,
      product.imageUrl,
      product.category,
      product.stockQuantity
    ]
  );
  return serializeProduct(result.rows[0]);
}

async function updateProduct(productId, product) {
  const result = await pool.query(
    `UPDATE products
     SET name = $1, description = $2, short_description = $3,
         price = $4, image_url = $5, category = $6, stock_quantity = $7
     WHERE id = $8
     RETURNING ${productFields}`,
    [
      product.name,
      product.description,
      product.shortDescription,
      product.price,
      product.imageUrl,
      product.category,
      product.stockQuantity,
      productId
    ]
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'Product not found.');
  }
  return serializeProduct(result.rows[0]);
}

async function deleteProduct(productId) {
  let result;
  try {
    result = await pool.query(
      'DELETE FROM products WHERE id = $1',
      [productId]
    );
  } catch (error) {
    if (
      ['23001', '23503'].includes(error.code)
      && error.constraint === 'order_items_product_id_fkey'
    ) {
      throw new HttpError(409, 'Products included in past orders cannot be deleted.');
    }
    throw error;
  }
  if (result.rowCount === 0) {
    throw new HttpError(404, 'Product not found.');
  }
}

module.exports = {
  createProduct,
  deleteProduct,
  listAdminProducts,
  updateProduct
};

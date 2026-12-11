require('dotenv').config();

const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../src/config/database');

const catalogPath = path.join(__dirname, '..', 'public', 'data', 'products.json');

function validateProducts(products) {
  if (!Array.isArray(products) || products.length === 0) {
    throw new TypeError('The product catalog must be a non-empty array.');
  }

  for (const product of products) {
    const imageUrl = new URL(product.image_url);
    if (
      !Number.isSafeInteger(product.id) ||
      product.id < 1 ||
      typeof product.name !== 'string' ||
      typeof product.description !== 'string' ||
      typeof product.short_description !== 'string' ||
      typeof product.category !== 'string' ||
      !Number.isFinite(product.price) ||
      product.price < 0 ||
      !Number.isInteger(product.stock_quantity) ||
      product.stock_quantity < 0 ||
      !['http:', 'https:'].includes(imageUrl.protocol)
    ) {
      throw new TypeError(`Invalid product in sample catalog: ${product.id}`);
    }
  }
}

async function seedProducts() {
  const products = JSON.parse(await fs.readFile(catalogPath, 'utf8'));
  validateProducts(products);

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    let inserted = 0;

    for (const product of products) {
      const result = await client.query(
        `INSERT INTO products
          (id, name, description, short_description, price, image_url, category, stock_quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [
          product.id,
          product.name,
          product.description,
          product.short_description,
          product.price,
          product.image_url,
          product.category,
          product.stock_quantity
        ]
      );
      inserted += result.rowCount;
    }

    await client.query(`
      SELECT setval(
        pg_get_serial_sequence('products', 'id'),
        COALESCE((SELECT MAX(id) FROM products), 1),
        EXISTS (SELECT 1 FROM products)
      )
    `);
    await client.query('COMMIT');
    console.info(`Seeded ${inserted} new products; existing product IDs were left unchanged.`);
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK');
    }
    throw error;
  } finally {
    if (client) {
      client.release();
    }
  }
}

seedProducts().catch((error) => {
  console.error('Product seeding failed:', error);
  process.exitCode = 1;
}).finally(() => pool.end());

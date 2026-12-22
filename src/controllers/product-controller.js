const pool = require('../config/database');
const HttpError = require('../errors/http-error');

const STORE_CATEGORIES = [
  'Accessories',
  'Appliances',
  'Baby Products',
  'Computers',
  'Fashion',
  'Gaming',
  'Health & Beauty',
  'Home',
  'Kitchen',
  'Phones & Tablets',
  'Sports & Outdoors',
  'Technology'
];

function serializeProduct(row) {
  const id = Number(row.id);
  const price = Number(row.price);
  const averageRating = Number(row.average_rating ?? 0);
  const reviewCount = Number(row.review_count ?? 0);
  if (
    !Number.isSafeInteger(id)
    || !Number.isFinite(price)
    || !Number.isFinite(averageRating)
    || !Number.isSafeInteger(reviewCount)
  ) {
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
    stock_quantity: row.stock_quantity,
    average_rating: averageRating,
    review_count: reviewCount
  };
}

const productQuery = `
  SELECT p.id, p.name, p.description, p.short_description, p.price,
         p.image_url, p.category, p.stock_quantity,
         COALESCE(AVG(pr.rating), 0)::numeric(4, 2) AS average_rating,
         COUNT(pr.id)::int AS review_count
  FROM products p
  LEFT JOIN product_reviews pr ON pr.product_id = p.id
`;

async function listProducts(req, res) {
  const result = await pool.query(
    `${productQuery}
     GROUP BY p.id
     ORDER BY p.id`
  );
  res.json(result.rows.map(serializeProduct));
}

async function getProduct(req, res) {
  const result = await pool.query(
    `${productQuery}
     WHERE p.id = $1
     GROUP BY p.id`,
    [req.params.id]
  );

  if (result.rowCount === 0) {
    throw new HttpError(404, 'Product not found.');
  }

  res.json(serializeProduct(result.rows[0]));
}

async function listCategories(req, res) {
  const result = await pool.query(
    'SELECT DISTINCT category FROM products'
  );
  const categories = new Set([
    ...STORE_CATEGORIES,
    ...result.rows.map((row) => row.category)
  ]);
  res.json([...categories].sort((a, b) => a.localeCompare(b)));
}

module.exports = { listProducts, getProduct, listCategories };

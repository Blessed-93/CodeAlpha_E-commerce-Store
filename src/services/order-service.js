const { randomUUID } = require('node:crypto');
const pool = require('../config/database');
const HttpError = require('../errors/http-error');
const { MAX_ORDER_TOTAL_CENTS, fromCents, toCents } = require('./money');

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new HttpError(400, 'An order must contain between 1 and 50 product lines.');
  }

  const quantities = new Map();
  for (const item of items) {
    if (
      !Number.isSafeInteger(item.productId) ||
      item.productId < 1 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      throw new HttpError(400, 'Each order item must have a valid product ID and positive quantity.');
    }

    const quantity = (quantities.get(item.productId) || 0) + item.quantity;
    if (!Number.isSafeInteger(quantity) || quantity > 2147483647) {
      throw new HttpError(400, 'Requested product quantity is too large.');
    }
    quantities.set(item.productId, quantity);
  }

  return [...quantities.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId - b.productId);
}

function createOrderReference() {
  return `FF-${randomUUID().replace(/-/g, '').slice(0, 24).toUpperCase()}`;
}

async function createOrder({ userId, customer, items }) {
  const normalizedItems = normalizeItems(items);
  const productIds = normalizedItems.map((item) => item.productId);
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const productResult = await client.query(
      `SELECT id, name, price, stock_quantity
       FROM products
       WHERE id = ANY($1::bigint[])
       ORDER BY id
       FOR UPDATE`,
      [productIds]
    );
    const products = new Map(productResult.rows.map((row) => [Number(row.id), row]));

    for (const item of normalizedItems) {
      const product = products.get(item.productId);
      if (!product) {
        throw new HttpError(404, `Product ${item.productId} was not found.`);
      }
      if (item.quantity > product.stock_quantity) {
        throw new HttpError(409, `Not enough stock for ${product.name}.`, {
          productId: item.productId,
          available: product.stock_quantity
        });
      }
    }

    const orderLines = normalizedItems.map((item) => {
      const product = products.get(item.productId);
      const unitPriceCents = toCents(product.price);
      return {
        ...item,
        product,
        unitPriceCents,
        subtotalCents: unitPriceCents * BigInt(item.quantity)
      };
    });
    const totalCents = orderLines.reduce((total, item) => total + item.subtotalCents, 0n);
    if (totalCents > MAX_ORDER_TOTAL_CENTS) {
      throw new HttpError(422, 'The order total exceeds the supported amount.');
    }

    const orderResult = await client.query(
      `INSERT INTO orders
        (order_reference, user_id, customer_name, email, phone, delivery_address, notes, total_amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id::text, order_reference, total_amount::text, order_status, payment_status, created_at`,
      [
        createOrderReference(),
        userId,
        customer.fullName,
        customer.email,
        customer.phone,
        customer.deliveryAddress,
        customer.notes || null,
        fromCents(totalCents)
      ]
    );
    const order = orderResult.rows[0];
    const savedItems = [];

    for (const item of orderLines) {
      const subtotal = fromCents(item.subtotalCents);
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.productId, item.quantity, item.product.price, subtotal]
      );

      const stockResult = await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1
         WHERE id = $2 AND stock_quantity >= $1
         RETURNING stock_quantity`,
        [item.quantity, item.productId]
      );
      if (stockResult.rowCount !== 1) {
        throw new HttpError(409, `Stock changed while ordering ${item.product.name}.`);
      }

      savedItems.push({
        productId: item.productId,
        name: item.product.name,
        quantity: item.quantity,
        unitPrice: fromCents(item.unitPriceCents),
        subtotal
      });
    }

    await client.query('COMMIT');
    transactionStarted = false;
    return {
      orderReference: order.order_reference,
      totalAmount: order.total_amount,
      orderStatus: order.order_status,
      paymentStatus: order.payment_status,
      createdAt: order.created_at,
      items: savedItems
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Unable to roll back failed order transaction:', rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

async function getOrder(reference, userId) {
  const ownershipFilter = userId === undefined ? '' : ' AND user_id = $2';
  const values = userId === undefined ? [reference] : [reference, userId];
  const orderResult = await pool.query(
    `SELECT id::text, order_reference, customer_name, email, phone, delivery_address,
            notes, total_amount::text, order_status, payment_status, created_at
     FROM orders
     WHERE order_reference = $1${ownershipFilter}`,
    values
  );

  if (orderResult.rowCount === 0) {
    throw new HttpError(404, 'Order not found.');
  }

  const order = orderResult.rows[0];
  const itemResult = await pool.query(
    `SELECT oi.product_id::text, p.name, p.image_url, oi.quantity,
            oi.unit_price::text, oi.subtotal::text
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1
     ORDER BY oi.id`,
    [order.id]
  );

  return {
    orderReference: order.order_reference,
    customerName: order.customer_name,
    email: order.email,
    phone: order.phone,
    deliveryAddress: order.delivery_address,
    notes: order.notes,
    totalAmount: order.total_amount,
    orderStatus: order.order_status,
    paymentStatus: order.payment_status,
    createdAt: order.created_at,
    items: itemResult.rows.map((item) => ({
      productId: Number(item.product_id),
      name: item.name,
      imageUrl: item.image_url,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      subtotal: item.subtotal
    }))
  };
}

function getOrderForUser(reference, userId) {
  return getOrder(reference, userId);
}

function getOrderForAdmin(reference) {
  return getOrder(reference);
}

module.exports = { createOrder, getOrderForAdmin, getOrderForUser };

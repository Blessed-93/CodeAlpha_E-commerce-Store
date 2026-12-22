const pool = require('../config/database');
const HttpError = require('../errors/http-error');

const ORDER_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

async function updateOrderStatus(reference, nextStatus, userId) {
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const ownerFilter = userId === undefined ? '' : ' AND user_id = $2';
    const values = userId === undefined ? [reference] : [reference, userId];
    const orderResult = await client.query(
      `SELECT id::text, order_status, payment_status
       FROM orders
       WHERE order_reference = $1${ownerFilter}
       FOR UPDATE`,
      values
    );
    if (orderResult.rowCount === 0) {
      throw new HttpError(404, 'Order not found.');
    }

    const order = orderResult.rows[0];
    if (order.order_status === nextStatus) {
      await client.query('COMMIT');
      transactionStarted = false;
      return { orderReference: reference, orderStatus: nextStatus };
    }

    if (userId !== undefined && (nextStatus !== 'cancelled' || order.order_status !== 'pending')) {
      throw new HttpError(409, 'Customers can only cancel pending orders.');
    }
    if (!ORDER_TRANSITIONS[order.order_status]?.includes(nextStatus)) {
      throw new HttpError(409, `An order cannot move from ${order.order_status} to ${nextStatus}.`);
    }
    if (nextStatus === 'cancelled' && order.payment_status === 'paid') {
      throw new HttpError(409, 'Paid orders must be refunded before they can be cancelled.');
    }

    if (nextStatus === 'cancelled') {
      const items = await client.query(
        `SELECT product_id::text, quantity
         FROM order_items
         WHERE order_id = $1
         ORDER BY product_id`,
        [order.id]
      );
      for (const item of items.rows) {
        const stockResult = await client.query(
          `UPDATE products
           SET stock_quantity = stock_quantity + $1
           WHERE id = $2 AND stock_quantity <= 2147483647 - $1
           RETURNING stock_quantity`,
          [item.quantity, item.product_id]
        );
        if (stockResult.rowCount !== 1) {
          throw new HttpError(409, 'Inventory could not be restored for this cancellation.');
        }
      }
    }

    await client.query(
      'UPDATE orders SET order_status = $1 WHERE id = $2',
      [nextStatus, order.id]
    );
    await client.query('COMMIT');
    transactionStarted = false;
    return { orderReference: reference, orderStatus: nextStatus };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Unable to roll back order status update:', rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

function cancelOrderForUser(reference, userId) {
  return updateOrderStatus(reference, 'cancelled', userId);
}

module.exports = { cancelOrderForUser, updateOrderStatus };

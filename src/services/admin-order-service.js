const pool = require('../config/database');
const { updateOrderStatus } = require('./order-status-service');

async function listAdminOrders() {
  const result = await pool.query(
    `SELECT o.order_reference, o.customer_name, o.email,
            o.total_amount::text, o.order_status, o.payment_status,
            o.created_at, COUNT(oi.id)::integer AS item_count
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT 100`
  );
  return result.rows.map((order) => ({
    orderReference: order.order_reference,
    customerName: order.customer_name,
    email: order.email,
    totalAmount: order.total_amount,
    orderStatus: order.order_status,
    paymentStatus: order.payment_status,
    createdAt: order.created_at,
    itemCount: order.item_count
  }));
}

async function updateAdminOrderStatus(reference, nextStatus) {
  return updateOrderStatus(reference, nextStatus);
}

module.exports = { listAdminOrders, updateAdminOrderStatus };

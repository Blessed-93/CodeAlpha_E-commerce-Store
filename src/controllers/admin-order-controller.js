const { getOrderForAdmin } = require('../services/order-service');
const {
  listAdminOrders,
  updateAdminOrderStatus
} = require('../services/admin-order-service');

async function listOrders(req, res) {
  res.json(await listAdminOrders());
}

async function getOrder(req, res) {
  res.json(await getOrderForAdmin(req.params.reference));
}

async function updateOrderStatus(req, res) {
  res.json(await updateAdminOrderStatus(req.params.reference, req.body.status));
}

module.exports = { getOrder, listOrders, updateOrderStatus };

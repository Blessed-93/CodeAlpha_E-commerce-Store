const { createOrder, getOrderForUser } = require('../services/order-service');

async function placeOrder(req, res) {
  const order = await createOrder({
    userId: req.authenticatedUserId,
    customer: req.body.customer,
    items: req.body.items
  });
  res.status(201).json(order);
}

async function getOrder(req, res) {
  const order = await getOrderForUser(req.params.reference, req.authenticatedUserId);
  res.json(order);
}

module.exports = { placeOrder, getOrder };

const {
  createProduct,
  listAdminProducts,
  updateProduct
} = require('../services/admin-product-service');

async function listProducts(req, res) {
  res.json(await listAdminProducts());
}

async function addProduct(req, res) {
  res.status(201).json(await createProduct(req.body));
}

async function editProduct(req, res) {
  res.json(await updateProduct(req.params.id, req.body));
}

module.exports = { addProduct, editProduct, listProducts };

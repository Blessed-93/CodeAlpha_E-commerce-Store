const {
  createProduct,
  deleteProduct,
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

async function removeProduct(req, res) {
  await deleteProduct(req.params.id);
  res.status(204).end();
}

module.exports = { addProduct, editProduct, listProducts, removeProduct };

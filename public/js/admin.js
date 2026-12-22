import { apiRequest } from './api.js';
import { formatPrice } from './catalog.js';

const form = document.querySelector('#admin-product-form');
const formHeading = document.querySelector('#product-form-heading');
const productIdField = document.querySelector('#product-id');
const saveButton = document.querySelector('#save-product-button');
const resetButton = document.querySelector('#reset-product-form');
const searchInput = document.querySelector('#inventory-search');
const inventoryRows = document.querySelector('#inventory-rows');
const inventoryEmpty = document.querySelector('#inventory-empty');
const statusMessage = document.querySelector('#admin-status');

let products = [];

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.className = `alert ${isError ? 'alert-danger' : 'alert-success'}`;
}

function clearStatus() {
  statusMessage.textContent = '';
  statusMessage.className = 'alert d-none';
}

function resetForm() {
  form.reset();
  productIdField.value = '';
  formHeading.textContent = 'Add a product';
  saveButton.textContent = 'Add product';
}

function editProduct(product) {
  productIdField.value = String(product.id);
  form.elements.name.value = product.name;
  form.elements.category.value = product.category;
  form.elements.price.value = product.price;
  form.elements.stockQuantity.value = String(product.stockQuantity);
  form.elements.shortDescription.value = product.shortDescription;
  form.elements.description.value = product.description;
  form.elements.imageUrl.value = product.imageUrl;
  formHeading.textContent = 'Edit product';
  saveButton.textContent = 'Save changes';
  clearStatus();
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  form.elements.name.focus({ preventScroll: true });
}

function makeProductRow(product) {
  const row = document.createElement('tr');
  const productCell = document.createElement('th');
  productCell.scope = 'row';

  const identity = document.createElement('div');
  identity.className = 'inventory-product';
  const image = document.createElement('img');
  image.className = 'inventory-thumbnail';
  image.src = product.imageUrl;
  image.alt = '';
  image.loading = 'lazy';
  const details = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = product.name;
  const category = document.createElement('span');
  category.textContent = product.category;
  details.append(name, category);
  identity.append(image, details);
  productCell.append(identity);

  const priceCell = document.createElement('td');
  priceCell.textContent = formatPrice(Number(product.price));

  const stockCell = document.createElement('td');
  const stockBadge = document.createElement('span');
  stockBadge.className = `stock-badge ${product.stockQuantity === 0 ? 'stock-empty' : product.stockQuantity <= 5 ? 'stock-low' : 'stock-available'}`;
  stockBadge.textContent = product.stockQuantity === 0
    ? 'Out of stock'
    : `${product.stockQuantity} in stock`;
  stockCell.append(stockBadge);

  const actionCell = document.createElement('td');
  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'btn btn-sm btn-outline-brand';
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', () => editProduct(product));
  actionCell.append(editButton);

  row.append(productCell, priceCell, stockCell, actionCell);
  return row;
}

function renderProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visibleProducts = products.filter((product) =>
    `${product.name} ${product.category}`.toLocaleLowerCase().includes(query)
  );
  inventoryRows.replaceChildren(...visibleProducts.map(makeProductRow));
  inventoryEmpty.classList.toggle('d-none', visibleProducts.length > 0);
}

function renderMetrics() {
  document.querySelector('#admin-product-count').textContent = String(products.length);
  document.querySelector('#admin-low-stock-count').textContent = String(
    products.filter((product) => product.stockQuantity <= 5).length
  );
  document.querySelector('#admin-units-count').textContent = products
    .reduce((total, product) => total + product.stockQuantity, 0)
    .toLocaleString();
}

async function loadProducts() {
  products = await apiRequest('/api/admin/products', { cache: 'no-store' });
  renderMetrics();
  renderProducts();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  const formData = new FormData(form);
  const product = Object.fromEntries(formData.entries());
  const productId = productIdField.value;
  delete product.id;
  saveButton.disabled = true;
  clearStatus();

  try {
    await apiRequest(
      productId ? `/api/admin/products/${encodeURIComponent(productId)}` : '/api/admin/products',
      {
        method: productId ? 'PUT' : 'POST',
        body: product
      }
    );
    resetForm();
    await loadProducts();
    showStatus(productId ? 'Product changes saved.' : 'Product added to the catalog.');
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    saveButton.disabled = false;
  }
});

resetButton.addEventListener('click', () => {
  resetForm();
  clearStatus();
});
searchInput.addEventListener('input', renderProducts);

loadProducts().catch((error) => {
  showStatus(error.message, true);
});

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
const orderRows = document.querySelector('#admin-order-rows');
const ordersEmpty = document.querySelector('#orders-empty');
const orderStatusFilter = document.querySelector('#order-status-filter');
const orderDetailModal = new window.bootstrap.Modal('#order-detail-modal');
const orderDetailTitle = document.querySelector('#order-detail-title');
const orderDetailContent = document.querySelector('#order-detail-content');
const orderNextStatus = document.querySelector('#order-next-status');
const saveOrderStatus = document.querySelector('#save-order-status');

let products = [];
let orders = [];
let selectedOrder;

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
  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'btn btn-sm btn-outline-danger';
  deleteButton.textContent = 'Delete';
  deleteButton.setAttribute('aria-label', `Delete ${product.name}`);
  deleteButton.addEventListener('click', () => deleteProduct(product, deleteButton));
  const actions = document.createElement('div');
  actions.className = 'd-flex flex-wrap gap-2';
  actions.append(editButton, deleteButton);
  actionCell.append(actions);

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

function formatOrderDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(date));
}

function makeOrderRow(order) {
  const row = document.createElement('tr');

  const referenceCell = document.createElement('th');
  referenceCell.scope = 'row';
  referenceCell.textContent = order.orderReference;

  const customerCell = document.createElement('td');
  const customer = document.createElement('div');
  customer.className = 'inventory-product-name';
  const customerName = document.createElement('strong');
  customerName.textContent = order.customerName;
  const customerEmail = document.createElement('span');
  customerEmail.textContent = order.email;
  customer.append(customerName, customerEmail);
  customerCell.append(customer);

  const totalCell = document.createElement('td');
  totalCell.textContent = formatPrice(Number(order.totalAmount));

  const statusCell = document.createElement('td');
  const statusBadge = document.createElement('span');
  statusBadge.className = `stock-badge order-status-${order.orderStatus}`;
  statusBadge.textContent = order.orderStatus;
  statusCell.append(statusBadge);

  const dateCell = document.createElement('td');
  dateCell.textContent = formatOrderDate(order.createdAt);

  const actionCell = document.createElement('td');
  const detailsButton = document.createElement('button');
  detailsButton.type = 'button';
  detailsButton.className = 'btn btn-sm btn-outline-brand';
  detailsButton.textContent = 'View';
  detailsButton.setAttribute('aria-label', `View order ${order.orderReference}`);
  detailsButton.addEventListener('click', () => openOrderDetails(order.orderReference));
  actionCell.append(detailsButton);

  row.append(referenceCell, customerCell, totalCell, statusCell, dateCell, actionCell);
  return row;
}

function renderOrders() {
  const status = orderStatusFilter.value;
  const visibleOrders = orders.filter((order) => !status || order.orderStatus === status);
  orderRows.replaceChildren(...visibleOrders.map(makeOrderRow));
  ordersEmpty.classList.toggle('d-none', visibleOrders.length > 0);
}

function appendDetail(details, label, value) {
  const term = document.createElement('dt');
  term.className = 'col-sm-4';
  term.textContent = label;
  const description = document.createElement('dd');
  description.className = 'col-sm-8';
  description.textContent = value || '—';
  details.append(term, description);
}

function renderOrderDetails(order) {
  selectedOrder = order;
  orderDetailTitle.textContent = `Order ${order.orderReference}`;
  orderDetailContent.replaceChildren();

  const details = document.createElement('dl');
  details.className = 'row order-detail-list';
  appendDetail(details, 'Customer', order.customerName);
  appendDetail(details, 'Email', order.email);
  appendDetail(details, 'Phone', order.phone);
  appendDetail(details, 'Delivery address', order.deliveryAddress);
  appendDetail(details, 'Order status', order.orderStatus);
  appendDetail(details, 'Payment status', order.paymentStatus);
  appendDetail(details, 'Order total', formatPrice(Number(order.totalAmount)));
  appendDetail(details, 'Notes', order.notes);

  const itemsHeading = document.createElement('h3');
  itemsHeading.className = 'h6 mt-3';
  itemsHeading.textContent = 'Items';
  const items = document.createElement('div');
  items.className = 'order-detail-items';
  order.items.forEach((item) => {
    const line = document.createElement('div');
    line.className = 'order-detail-item';
    const description = document.createElement('span');
    description.textContent = `${item.name} · ${item.quantity} × ${formatPrice(Number(item.unitPrice))}`;
    const subtotal = document.createElement('strong');
    subtotal.textContent = formatPrice(Number(item.subtotal));
    line.append(description, subtotal);
    items.append(line);
  });
  orderDetailContent.append(details, itemsHeading, items);

  const transitions = {
    pending: ['processing', 'cancelled'],
    processing: ['completed', 'cancelled'],
    completed: [],
    cancelled: []
  };
  const choices = [order.orderStatus, ...transitions[order.orderStatus]];
  orderNextStatus.replaceChildren(...choices.map((status) => {
    const option = document.createElement('option');
    option.value = status;
    option.textContent = status[0].toUpperCase() + status.slice(1);
    return option;
  }));
  saveOrderStatus.disabled = transitions[order.orderStatus].length === 0;
  saveOrderStatus.textContent = order.orderStatus === 'cancelled'
    || order.orderStatus === 'completed'
    ? 'No further changes'
    : 'Save status';
}

async function openOrderDetails(reference) {
  clearStatus();
  try {
    const order = await apiRequest(`/api/admin/orders/${encodeURIComponent(reference)}`, {
      cache: 'no-store'
    });
    renderOrderDetails(order);
    orderDetailModal.show();
  } catch (error) {
    showStatus(error.message, true);
  }
}

async function loadProducts() {
  products = await apiRequest('/api/admin/products', { cache: 'no-store' });
  renderMetrics();
  renderProducts();
}

async function loadOrders() {
  orders = await apiRequest('/api/admin/orders', { cache: 'no-store' });
  renderOrders();
}

async function deleteProduct(product, button) {
  if (!window.confirm(`Delete "${product.name}"? Products included in past orders cannot be deleted.`)) {
    return;
  }

  button.disabled = true;
  clearStatus();
  try {
    await apiRequest(`/api/admin/products/${encodeURIComponent(product.id)}`, {
      method: 'DELETE'
    });
  } catch (error) {
    showStatus(error.message, true);
    button.disabled = false;
    return;
  }

  if (productIdField.value === String(product.id)) {
    resetForm();
  }
  try {
    await loadProducts();
    showStatus(`"${product.name}" was removed from the catalog.`);
  } catch (error) {
    showStatus(`Product deleted, but the inventory could not refresh: ${error.message}`, true);
  } finally {
    button.disabled = false;
  }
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
orderStatusFilter.addEventListener('change', renderOrders);

saveOrderStatus.addEventListener('click', async () => {
  if (!selectedOrder || orderNextStatus.value === selectedOrder.orderStatus) {
    return;
  }
  if (
    orderNextStatus.value === 'cancelled'
    && !window.confirm('Cancel this order and return its items to available stock?')
  ) {
    return;
  }

  saveOrderStatus.disabled = true;
  try {
    const result = await apiRequest(
      `/api/admin/orders/${encodeURIComponent(selectedOrder.orderReference)}/status`,
      { method: 'PATCH', body: { status: orderNextStatus.value } }
    );
    await loadOrders();
    const refreshedOrder = await apiRequest(
      `/api/admin/orders/${encodeURIComponent(selectedOrder.orderReference)}`,
      { cache: 'no-store' }
    );
    renderOrderDetails(refreshedOrder);
    showStatus(`Order ${result.orderReference} is now ${result.orderStatus}.`);
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    saveOrderStatus.disabled = !selectedOrder
      || !['pending', 'processing'].includes(selectedOrder.orderStatus);
  }
});

Promise.all([loadProducts(), loadOrders()]).catch((error) => {
  showStatus(error.message, true);
});

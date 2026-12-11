import { ApiError, apiRequest } from './api.js';
import { redirectToLogin, requireUser } from './auth-page.js';
import { formatPrice } from './catalog.js';

const orderContent = document.querySelector('#order-content');
const orderError = document.querySelector('#order-error');
const orderConfirmation = document.querySelector('#order-confirmation');
const searchParams = new URLSearchParams(window.location.search);
const reference = searchParams.get('reference');
const isNewOrder = searchParams.get('placed') === '1';

function addDetailRow(container, label, value) {
  const row = document.createElement('div');
  row.className = 'order-detail-row';
  const key = document.createElement('span');
  key.textContent = label;
  const detail = document.createElement('strong');
  detail.textContent = value;
  row.append(key, detail);
  container.append(row);
}

function createOrderItem(item) {
  const row = document.createElement('article');
  row.className = 'order-item-row';
  const image = document.createElement('img');
  image.src = item.imageUrl;
  image.alt = item.name;
  image.loading = 'lazy';
  const info = document.createElement('div');
  const name = document.createElement('h3');
  name.textContent = item.name;
  const quantity = document.createElement('p');
  quantity.textContent = `${item.quantity} × ${formatPrice(item.unitPrice)}`;
  info.append(name, quantity);
  const subtotal = document.createElement('strong');
  subtotal.textContent = formatPrice(item.subtotal);
  row.append(image, info, subtotal);
  return row;
}

async function loadOrder() {
  const user = await requireUser();
  if (!user) {
    return;
  }
  if (!reference) {
    throw new Error('An order reference is required.');
  }

  const order = await apiRequest(`/api/orders/${encodeURIComponent(reference)}`);
  document.querySelector('#order-reference').textContent = order.orderReference;
  document.querySelector('#order-status').textContent = order.orderStatus;
  document.querySelector('#payment-status').textContent = order.paymentStatus;
  document.querySelector('#order-items').replaceChildren(...order.items.map(createOrderItem));
  addDetailRow(document.querySelector('#order-customer'), 'Name', order.customerName);
  addDetailRow(document.querySelector('#order-customer'), 'Email', order.email);
  addDetailRow(document.querySelector('#order-customer'), 'Phone', order.phone);
  addDetailRow(document.querySelector('#order-customer'), 'Delivery address', order.deliveryAddress);
  document.querySelector('#order-total').textContent = formatPrice(order.totalAmount);
  orderContent.classList.remove('d-none');
  if (isNewOrder) {
    orderConfirmation.classList.remove('d-none');
  }
}

loadOrder().catch((error) => {
  if (error instanceof ApiError && error.status === 401) {
    redirectToLogin();
    return;
  }
  orderError.textContent = error.message;
  orderError.classList.remove('d-none');
});

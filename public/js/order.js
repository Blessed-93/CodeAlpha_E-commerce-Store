import { ApiError, apiRequest } from './api.js';
import { redirectToLogin, requireUser } from './auth-page.js';
import { formatPrice } from './catalog.js';

const orderContent = document.querySelector('#order-content');
const orderError = document.querySelector('#order-error');
const orderConfirmation = document.querySelector('#order-confirmation');
const orderProgress = document.querySelector('#order-progress');
const orderCancelledMessage = document.querySelector('#order-cancelled-message');
const cancelOrderButton = document.querySelector('#order-cancel');
const searchParams = new URLSearchParams(window.location.search);
const reference = searchParams.get('reference');
const isNewOrder = searchParams.get('placed') === '1';

const fulfillmentSteps = [
  { status: 'pending', label: 'Order received' },
  { status: 'processing', label: 'Being prepared' },
  { status: 'completed', label: 'Fulfilled' }
];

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

function renderOrderProgress(status) {
  if (status === 'cancelled') {
    orderProgress.classList.add('d-none');
    orderCancelledMessage.classList.remove('d-none');
    return;
  }

  const currentStep = fulfillmentSteps.findIndex((step) => step.status === status);
  if (currentStep === -1) {
    throw new Error('The order has an unsupported fulfillment status.');
  }

  orderProgress.replaceChildren(...fulfillmentSteps.map((step, index) => {
    const item = document.createElement('li');
    item.className = 'order-progress-step';
    if (index < currentStep) {
      item.classList.add('is-complete');
    } else if (index === currentStep) {
      item.classList.add('is-current');
      item.setAttribute('aria-current', 'step');
    }

    const marker = document.createElement('span');
    marker.className = 'order-progress-marker';
    marker.textContent = String(index + 1);
    marker.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = step.label;
    item.append(marker, label);
    return item;
  }));
  orderProgress.classList.remove('d-none');
  orderCancelledMessage.classList.add('d-none');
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
  renderOrderProgress(order.orderStatus);
  cancelOrderButton.classList.toggle('d-none', order.orderStatus !== 'pending');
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

async function cancelOrder() {
  if (!window.confirm('Cancel this pending order? Its items will be returned to stock.')) {
    return;
  }

  cancelOrderButton.disabled = true;
  orderError.classList.add('d-none');
  try {
    const result = await apiRequest(
      `/api/account/orders/${encodeURIComponent(reference)}/cancel`,
      { method: 'PATCH' }
    );
    document.querySelector('#order-status').textContent = result.orderStatus;
    renderOrderProgress(result.orderStatus);
    cancelOrderButton.classList.add('d-none');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirectToLogin();
      return;
    }
    orderError.textContent = error.message;
    orderError.classList.remove('d-none');
  } finally {
    cancelOrderButton.disabled = false;
  }
}

cancelOrderButton.addEventListener('click', cancelOrder);

loadOrder().catch((error) => {
  if (error instanceof ApiError && error.status === 401) {
    redirectToLogin();
    return;
  }
  orderError.textContent = error.message;
  orderError.classList.remove('d-none');
});

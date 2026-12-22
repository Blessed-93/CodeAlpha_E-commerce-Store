import { ApiError, apiRequest } from './api.js';
import { redirectToLogin, requireUser } from './auth-page.js';
import { formatPrice } from './catalog.js';

const ordersContent = document.querySelector('#orders-content');
const ordersList = document.querySelector('#orders-list');
const ordersEmpty = document.querySelector('#orders-empty');
const ordersNoResults = document.querySelector('#orders-no-results');
const ordersFilters = document.querySelector('#orders-filters');
const ordersError = document.querySelector('#orders-error');
const orderSearch = document.querySelector('#order-search');
const orderStatusFilter = document.querySelector('#order-status-filter');
const clearOrderFilters = document.querySelector('#clear-order-filters');

let orders = [];

function createOrderCard(order) {
  const item = document.createElement('article');
  item.className = 'history-card';

  const header = document.createElement('div');
  header.className = 'history-card-header';
  const reference = document.createElement('h2');
  reference.className = 'history-reference';
  reference.textContent = order.orderReference;
  const status = document.createElement('span');
  status.className = 'status-pill';
  status.textContent = order.orderStatus;
  header.append(reference, status);

  const details = document.createElement('div');
  details.className = 'history-details';
  const date = document.createElement('span');
  date.textContent = new Date(order.createdAt).toLocaleDateString();
  const count = document.createElement('span');
  count.textContent = `${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}`;
  const total = document.createElement('strong');
  total.textContent = formatPrice(order.totalAmount);
  details.append(date, count, total);

  const link = document.createElement('a');
  link.className = 'text-link mt-3';
  link.href = `/order.html?reference=${encodeURIComponent(order.orderReference)}`;
  link.textContent = 'View order details';
  item.append(header, details, link);
  return item;
}

function renderOrders() {
  const query = orderSearch.value.trim().toLocaleLowerCase();
  const status = orderStatusFilter.value;
  const visibleOrders = orders.filter((order) => {
    const matchesReference = order.orderReference.toLocaleLowerCase().includes(query);
    return matchesReference && (!status || order.orderStatus === status);
  });

  ordersList.replaceChildren(...visibleOrders.map(createOrderCard));
  ordersEmpty.classList.toggle('d-none', orders.length > 0);
  ordersFilters.classList.toggle('d-none', orders.length === 0);
  ordersNoResults.classList.toggle('d-none', orders.length === 0 || visibleOrders.length > 0);
  ordersList.classList.toggle('d-none', visibleOrders.length === 0);
}

async function loadOrders() {
  const user = await requireUser();
  if (!user) {
    return;
  }

  const result = await apiRequest('/api/account/orders');
  orders = result.orders;
  ordersContent.classList.remove('d-none');
  renderOrders();
}

orderSearch.addEventListener('input', renderOrders);
orderStatusFilter.addEventListener('change', renderOrders);
clearOrderFilters.addEventListener('click', () => {
  orderSearch.value = '';
  orderStatusFilter.value = '';
  renderOrders();
});

loadOrders().catch((error) => {
  if (error instanceof ApiError && error.status === 401) {
    redirectToLogin();
    return;
  }
  ordersError.textContent = error.message;
  ordersError.classList.remove('d-none');
});

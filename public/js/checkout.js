import { ApiError, apiRequest } from './api.js';
import { redirectToLogin, requireUser } from './auth-page.js';
import { formatPrice, loadProducts } from './catalog.js';
import { clearCart, getCart, resolveCartProducts } from './cart.js';

const checkoutContent = document.querySelector('#checkout-content');
const emptyState = document.querySelector('#checkout-empty');
const errorMessage = document.querySelector('#checkout-error');
const form = document.querySelector('#checkout-form');
const submitButton = document.querySelector('#place-order-button');
const checkoutItems = document.querySelector('#checkout-items');
const checkoutTotal = document.querySelector('#checkout-total');
const checkoutItemCount = document.querySelector('#checkout-item-count');

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('d-none');
}

function renderSummary(items) {
  checkoutItems.replaceChildren(...items.map(({ product, quantity }) => {
    const row = document.createElement('div');
    row.className = 'checkout-line';

    const description = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = product.name;
    const quantityText = document.createElement('span');
    quantityText.textContent = `Qty ${quantity} × ${formatPrice(product.price)}`;
    description.append(name, quantityText);

    const subtotal = document.createElement('strong');
    subtotal.textContent = formatPrice(product.price * quantity);
    row.append(description, subtotal);
    return row;
  }));

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  checkoutTotal.textContent = formatPrice(total);
  checkoutItemCount.textContent = String(count);
  checkoutContent.classList.toggle('d-none', items.length === 0);
  emptyState.classList.toggle('d-none', items.length > 0);
}

function prefillCustomer(user) {
  form.elements.fullName.value = user.fullName;
  form.elements.email.value = user.email;
  form.elements.phone.value = user.phone;
}

async function refreshSummary(refreshProducts = false) {
  const products = await loadProducts({ refresh: refreshProducts });
  const items = resolveCartProducts(products);
  renderSummary(items);
  return items;
}

async function initializeCheckout() {
  const user = await requireUser();
  if (!user) {
    return;
  }

  prefillCustomer(user);
  await refreshSummary(true);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  const items = getCart();
  if (items.length === 0) {
    renderSummary([]);
    return;
  }

  submitButton.disabled = true;
  errorMessage.classList.add('d-none');
  try {
    const formData = new FormData(form);
    const order = await apiRequest('/api/orders', {
      method: 'POST',
      body: {
        customer: {
          fullName: formData.get('fullName'),
          email: formData.get('email'),
          phone: formData.get('phone'),
          deliveryAddress: formData.get('deliveryAddress'),
          notes: formData.get('notes')
        },
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity
        }))
      }
    });

    clearCart();
    window.location.assign(
      `/order.html?reference=${encodeURIComponent(order.orderReference)}&placed=1`
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirectToLogin();
      return;
    }

    if (error instanceof ApiError && error.status === 409) {
      try {
        await refreshSummary(true);
      } catch (refreshError) {
        console.error('Unable to refresh checkout stock after an order conflict.', refreshError);
      }
    }
    showError(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

initializeCheckout().catch((error) => {
  if (error instanceof ApiError && error.status === 401) {
    redirectToLogin();
    return;
  }
  showError(error.message);
});

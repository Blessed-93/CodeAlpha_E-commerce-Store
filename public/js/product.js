import { ApiError } from './api.js';
import { loadProduct, formatPrice } from './catalog.js';
import { addToCart } from './cart.js';
import { showToast } from './site.js';

const detail = document.querySelector('#product-detail');
const errorMessage = document.querySelector('#product-error');
const breadcrumb = document.querySelector('#breadcrumb-product');
const productId = Number(new URLSearchParams(window.location.search).get('id'));

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('d-none');
}

if (!Number.isSafeInteger(productId) || productId < 1) {
  showError('We could not find that product. Browse the shop to see the collection.');
} else {
  loadProduct(productId)
    .then((product) => {
      document.title = `${product.name} — Form & Field`;
      breadcrumb.textContent = product.name;

      const row = document.createElement('div');
      row.className = 'row align-items-center g-4 g-lg-5';

      const imageColumn = document.createElement('div');
      imageColumn.className = 'col-lg-6';
      const image = document.createElement('img');
      image.className = 'product-detail-image';
      image.src = product.image_url;
      image.alt = product.name;
      imageColumn.append(image);

      const infoColumn = document.createElement('div');
      infoColumn.className = 'col-lg-6';
      const copy = document.createElement('section');
      copy.className = 'detail-copy';
      copy.setAttribute('aria-labelledby', 'product-name');

      const category = document.createElement('p');
      category.className = 'eyebrow';
      category.textContent = product.category;
      const name = document.createElement('h1');
      name.id = 'product-name';
      name.textContent = product.name;
      const price = document.createElement('p');
      price.className = 'detail-price';
      price.textContent = formatPrice(product.price);
      const description = document.createElement('p');
      description.className = 'detail-description';
      description.textContent = product.description;
      const stock = document.createElement('p');
      stock.className = 'stock-status';
      stock.textContent = product.stock_quantity > 0
        ? `${product.stock_quantity} available`
        : 'Currently out of stock';

      const actions = document.createElement('div');
      actions.className = 'detail-actions';
      const quantityWrap = document.createElement('div');
      quantityWrap.className = 'quantity-control';
      const label = document.createElement('label');
      label.className = 'form-label';
      label.htmlFor = 'product-quantity';
      label.textContent = 'Quantity';
      const quantity = document.createElement('input');
      quantity.className = 'form-control';
      quantity.id = 'product-quantity';
      quantity.type = 'number';
      quantity.min = '1';
      quantity.max = String(product.stock_quantity);
      quantity.value = '1';
      quantity.step = '1';
      quantity.disabled = product.stock_quantity < 1;
      quantityWrap.append(label, quantity);

      const addButton = document.createElement('button');
      addButton.className = 'btn btn-brand btn-lg';
      addButton.type = 'button';
      addButton.textContent = product.stock_quantity > 0 ? 'Add to cart' : 'Sold out';
      addButton.disabled = product.stock_quantity < 1;
      addButton.addEventListener('click', () => {
        const amount = Number(quantity.value);
        if (!Number.isInteger(amount) || amount < 1 || amount > product.stock_quantity) {
          showToast(`Choose a whole number between 1 and ${product.stock_quantity}.`);
          quantity.focus();
          return;
        }
        showToast(addToCart(product, amount).message);
      });

      actions.append(quantityWrap, addButton);
      copy.append(category, name, price, description, stock, actions);
      infoColumn.append(copy);
      row.append(imageColumn, infoColumn);
      detail.append(row);
    })
    .catch((error) => {
      if (error instanceof ApiError && error.status === 404) {
        showError('We could not find that product. Browse the shop to see the collection.');
        return;
      }
      console.error('Unable to load product details.', error);
      showError('Product details could not be loaded. Please try again later.');
    });
}

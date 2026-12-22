import { addToCart } from './cart.js';
import { apiRequest } from './api.js';
import { showToast } from './site.js';

let productsPromise;

export function loadProducts({ refresh = false } = {}) {
  if (refresh || !productsPromise) {
    productsPromise = apiRequest('/api/products', { cache: 'no-store' })
      .then((products) => {
        if (!Array.isArray(products)) {
          throw new TypeError('The product API must return an array.');
        }
        return products;
      })
      .catch((error) => {
        productsPromise = undefined;
        throw error;
      });
  }
  return productsPromise;
}

export function loadProduct(productId) {
  return apiRequest(`/api/products/${encodeURIComponent(productId)}`, { cache: 'no-store' });
}

export function formatPrice(price) {
  const amount = new Intl.NumberFormat('en-KE', {
    maximumFractionDigits: 0
  }).format(price);
  return `KSh ${amount}`;
}

export function renderProductCard(product) {
  const column = document.createElement('div');
  column.className = 'col-6 col-lg-3';

  const article = document.createElement('article');
  article.className = 'product-card card';

  const imageLink = document.createElement('a');
  imageLink.className = 'product-image-link';
  imageLink.href = `/product.html?id=${encodeURIComponent(product.id)}`;
  imageLink.setAttribute('aria-label', `View ${product.name}`);

  const image = document.createElement('img');
  image.className = 'product-image';
  image.src = product.image_url;
  image.alt = product.name;
  image.loading = 'lazy';
  imageLink.append(image);

  const body = document.createElement('div');
  body.className = 'card-body';

  const category = document.createElement('span');
  category.className = 'product-category';
  category.textContent = product.category;

  const title = document.createElement('h3');
  title.className = 'product-title';
  const titleLink = document.createElement('a');
  titleLink.href = imageLink.href;
  titleLink.textContent = product.name;
  title.append(titleLink);

  const description = document.createElement('p');
  description.className = 'product-description';
  description.textContent = product.short_description;

  const metadata = document.createElement('div');
  metadata.className = 'product-card-meta';
  const stock = document.createElement('span');
  stock.className = 'product-stock';
  stock.textContent = product.stock_quantity === 0
    ? 'Out of stock'
    : product.stock_quantity <= 5
      ? `Only ${product.stock_quantity} left`
      : `${product.stock_quantity} left`;
  stock.classList.toggle('product-stock-low', product.stock_quantity <= 5);

  const rating = document.createElement('span');
  rating.className = product.review_count > 0
    ? 'product-rating'
    : 'product-rating product-rating-empty';
  if (product.review_count > 0) {
    rating.setAttribute(
      'aria-label',
      `${product.average_rating.toFixed(1)} out of 5 from ${product.review_count} reviews`
    );
    rating.textContent = `★ ${product.average_rating.toFixed(1)} (${product.review_count})`;
  } else {
    rating.textContent = 'No reviews yet';
  }
  metadata.append(stock, rating);

  const bottom = document.createElement('div');
  bottom.className = 'product-card-bottom';

  const price = document.createElement('span');
  price.className = 'product-price';
  price.textContent = formatPrice(product.price);

  const addButton = document.createElement('button');
  addButton.className = 'btn btn-sm btn-outline-brand';
  addButton.type = 'button';
  addButton.textContent = product.stock_quantity > 0 ? 'Add to cart' : 'Sold out';
  addButton.disabled = product.stock_quantity < 1;
  addButton.addEventListener('click', () => {
    const result = addToCart(product);
    showToast(result.message);
  });

  bottom.append(price, addButton);
  body.append(category, title, description, metadata, bottom);
  article.append(imageLink, body);
  column.append(article);
  return column;
}

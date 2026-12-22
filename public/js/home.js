import { apiRequest } from './api.js';
import { loadProducts, renderProductCard } from './catalog.js';

const categoryGrid = document.querySelector('#category-grid');
const featuredGrid = document.querySelector('#featured-grid');

function makeCategoryCard(category, product) {
  const column = document.createElement('div');
  column.className = 'col-6 col-md-3';

  const link = document.createElement('a');
  link.className = 'category-card';
  link.href = `/shop.html?category=${encodeURIComponent(category)}`;

  if (product) {
    const imageWrap = document.createElement('span');
    imageWrap.className = 'category-image';
    const image = document.createElement('img');
    image.src = product.image_url;
    image.alt = '';
    image.loading = 'lazy';
    imageWrap.append(image);
    link.append(imageWrap);
  } else {
    link.classList.add('category-card-text-only');
  }

  const title = document.createElement('span');
  title.className = 'category-title';
  title.append(document.createTextNode(category));
  const icon = document.createElement('i');
  icon.className = 'bi bi-arrow-up-right';
  icon.setAttribute('aria-hidden', 'true');
  title.append(icon);
  link.append(title);
  column.append(link);
  return column;
}

Promise.all([loadProducts(), apiRequest('/api/categories')])
  .then(([products, categories]) => {
    if (!Array.isArray(categories)) {
      throw new TypeError('The category API must return an array.');
    }
    const productsByCategory = new Map(
      products.map((product) => [product.category, product])
    );
    categories.forEach((category) => {
      const representative = productsByCategory.get(category);
      categoryGrid.append(makeCategoryCard(category, representative));
    });

    products.slice(0, 4).forEach((product) => {
      featuredGrid.append(renderProductCard(product));
    });
  })
  .catch((error) => {
    console.error('Unable to load homepage products.', error);
    categoryGrid.innerHTML = '<p class="col-12 alert alert-warning" role="alert">The collection could not be loaded. Please try again later.</p>';
    featuredGrid.replaceChildren();
  });

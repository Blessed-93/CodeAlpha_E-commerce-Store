import { apiRequest } from './api.js';
import { loadProducts, renderProductCard } from './catalog.js';

const searchInput = document.querySelector('#product-search');
const categoryFilter = document.querySelector('#category-filter');
const sortSelect = document.querySelector('#price-sort');
const productGrid = document.querySelector('#product-grid');
const resultsCount = document.querySelector('#results-count');
const emptyState = document.querySelector('#shop-empty');
const errorMessage = document.querySelector('#shop-error');
const clearFilters = document.querySelector('#clear-filters');

let products = [];

function renderProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const category = categoryFilter.value;
  const filtered = products.filter((product) => {
    const matchesCategory = !category || product.category === category;
    const searchable = `${product.name} ${product.category} ${product.short_description}`.toLocaleLowerCase();
    return matchesCategory && searchable.includes(query);
  });

  if (sortSelect.value === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortSelect.value === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortSelect.value === 'name') {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  productGrid.replaceChildren(...filtered.map((product) => {
    return renderProductCard(product);
  }));
  resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}`;
  emptyState.classList.toggle('d-none', filtered.length > 0);
  productGrid.classList.toggle('d-none', filtered.length === 0);
}

Promise.all([loadProducts(), apiRequest('/api/categories')])
  .then(([catalog, categories]) => {
    products = catalog;
    if (!Array.isArray(categories)) {
      throw new TypeError('The category API must return an array.');
    }
    categories.forEach((category) => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      categoryFilter.append(option);
    });

    const searchParams = new URLSearchParams(window.location.search);
    const requestedCategory = searchParams.get('category');
    if (categories.includes(requestedCategory)) {
      categoryFilter.value = requestedCategory;
    }
    searchInput.value = (searchParams.get('q') || '').slice(0, 120);
    renderProducts();
  })
  .catch((error) => {
    console.error('Unable to load the shop catalog.', error);
    errorMessage.textContent = 'The collection could not be loaded. Please try again later.';
    errorMessage.classList.remove('d-none');
  });

searchInput.addEventListener('input', renderProducts);
categoryFilter.addEventListener('change', renderProducts);
sortSelect.addEventListener('change', renderProducts);
clearFilters.addEventListener('click', () => {
  searchInput.value = '';
  categoryFilter.value = '';
  sortSelect.value = 'featured';
  renderProducts();
});

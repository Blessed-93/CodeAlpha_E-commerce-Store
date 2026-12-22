import { loadProducts, renderProductCard } from './catalog.js';

const categoryGrid = document.querySelector('#category-grid');
const featuredGrid = document.querySelector('#featured-grid');

function makeCategoryCard(category, product) {
  const column = document.createElement('div');
  column.className = 'col-6 col-md-3';

  const link = document.createElement('a');
  link.className = 'category-card';
  link.href = `/shop.html?category=${encodeURIComponent(category)}`;

  const imageWrap = document.createElement('span');
  imageWrap.className = 'category-image';
  const image = document.createElement('img');
  image.src = product.image_url;
  image.alt = '';
  image.loading = 'lazy';
  imageWrap.append(image);
  link.append(imageWrap);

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

loadProducts()
  .then((products) => {
    const categories = [...new Set(products.map((product) => product.category))];
    categories.forEach((category) => {
      const representative = products.find((product) => product.category === category);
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

import { getCartCount } from './cart.js';
import { apiRequest } from './api.js';

let toastTimeout;

function addNavLink(list, label, href, page) {
  const item = document.createElement('li');
  item.className = 'nav-item';
  const link = document.createElement('a');
  link.className = 'nav-link';
  link.href = href;
  link.textContent = label;
  if (page) {
    link.dataset.nav = page;
  }
  item.append(link);
  list.append(item);
}

function markActivePage(header) {
  const currentPath = window.location.pathname;
  const activePage = currentPath === '/shop.html' || currentPath === '/product.html'
    ? 'shop'
    : currentPath === '/' || currentPath === '/index.html'
      ? 'home'
      : currentPath === '/account.html'
        ? 'account'
        : currentPath === '/orders.html' || currentPath === '/order.html'
          ? 'orders'
          : currentPath === '/admin.html'
            ? 'admin'
          : '';
  const activeLink = header.querySelector(`[data-nav="${activePage}"]`);
  if (activeLink) {
    activeLink.classList.add('active');
    activeLink.setAttribute('aria-current', 'page');
  }
}

function renderNavigation(user) {
  const header = document.querySelector('#site-header');
  const list = header?.querySelector('#primary-navigation-items');
  if (!list) {
    return;
  }

  list.replaceChildren();
  addNavLink(list, 'Home', '/', 'home');
  addNavLink(list, 'About', '/#about');
  addNavLink(list, 'Contact', '/#contact');

  if (user) {
    addNavLink(list, 'My Account', '/account.html', 'account');
    addNavLink(list, 'My Orders', '/orders.html', 'orders');
    if (user.role === 'admin') {
      addNavLink(list, 'Admin', '/admin.html', 'admin');
    }

    const item = document.createElement('li');
    item.className = 'nav-item';
    const button = document.createElement('button');
    button.className = 'nav-link nav-logout';
    button.type = 'button';
    button.textContent = 'Sign out';
    button.addEventListener('click', async () => {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
        window.location.assign('/');
      } catch (error) {
        showToast(error.message);
      }
    });
    item.append(button);
    list.append(item);
  } else {
    addNavLink(list, 'Sign in', '/login.html', 'login');
    addNavLink(list, 'Create account', '/register.html', 'register');
  }

  markActivePage(header);

  const accountLink = header.querySelector('#header-account-link');
  if (accountLink) {
    accountLink.href = user ? '/account.html' : '/login.html';
    accountLink.querySelector('span').textContent = user ? 'Account' : 'Sign in';
    accountLink.setAttribute('aria-label', user ? 'My account' : 'Sign in');
  }
}

function renderCategoryLinks() {
  const container = document.querySelector('#header-category-links');
  if (!container) {
    return;
  }

  apiRequest('/api/categories')
    .then((categories) => {
      if (!Array.isArray(categories)) {
        throw new TypeError('The category API must return an array.');
      }
      const links = categories.map((category) => {
        const link = document.createElement('a');
        link.className = 'category-nav-link';
        link.href = `/shop.html?category=${encodeURIComponent(category)}`;
        link.textContent = category;
        return link;
      });
      container.replaceChildren(...links);
    })
    .catch((error) => console.error('Unable to load navigation categories.', error));
}

function renderHeader() {
  const header = document.querySelector('#site-header');
  if (!header) {
    return;
  }

  header.innerHTML = `
    <div class="festive-strip">
      <div class="container festive-message">
        <span><i class="bi bi-stars" aria-hidden="true"></i> Christmas joy, New Year finds</span>
        <a href="/shop.html">Find something thoughtful <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
      </div>
    </div>
    <nav class="navbar navbar-expand-lg navbar-light site-nav" aria-label="Main navigation">
      <div class="container">
        <div class="header-main">
          <a class="navbar-brand" href="/" aria-label="Tenda home">
            <span class="brand-mark" aria-hidden="true">t</span><span class="brand-wordmark">TENDA</span>
          </a>
          <form class="header-search" action="/shop.html" method="get" role="search">
            <label class="visually-hidden" for="site-search">Search products and categories</label>
            <div class="header-search-field">
              <i class="bi bi-search" aria-hidden="true"></i>
              <input id="site-search" name="q" type="search" placeholder="Search products, categories and more" autocomplete="off" maxlength="120">
              <button type="submit">Search</button>
            </div>
          </form>
          <div class="header-actions">
            <a id="header-account-link" class="header-action" href="/login.html" aria-label="Sign in">
              <i class="bi bi-person-circle" aria-hidden="true"></i><span class="header-action-label">Sign in</span>
            </a>
            <a class="nav-cart header-action" href="/cart.html" aria-label="Shopping cart, ${getCartCount()} items">
              <i class="bi bi-cart3" aria-hidden="true"></i>
              <span class="header-action-label">Cart</span>
              <span class="cart-count" id="nav-cart-count" aria-hidden="true">${getCartCount()}</span>
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#primary-navigation" aria-controls="primary-navigation" aria-expanded="false" aria-label="Toggle navigation">
              <span class="navbar-toggler-icon"></span>
            </button>
          </div>
        </div>
      </div>
      <div class="collapse navbar-collapse" id="primary-navigation">
        <div class="header-secondary">
          <div class="header-secondary-inner">
            <ul class="navbar-nav header-utility-links" id="primary-navigation-items"></ul>
            <nav class="category-nav" aria-label="Shop by category">
              <a class="category-nav-link" data-nav="shop" href="/shop.html">Shop all</a>
              <div id="header-category-links" class="category-nav-links"></div>
            </nav>
          </div>
        </div>
      </div>
    </nav>`;

  renderNavigation(null);
  renderCategoryLinks();
  apiRequest('/api/auth/me')
    .then(({ user }) => renderNavigation(user))
    .catch((error) => console.error('Unable to load authentication state.', error));
}

function renderFooter() {
  const footer = document.querySelector('#site-footer');
  if (!footer) {
    return;
  }

  footer.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="row g-4">
          <div class="col-md-6 col-lg-5">
            <a class="footer-brand" href="/">TENDA</a>
            <p class="footer-copy mt-3 mb-0">Thoughtful finds for everyday living, festive celebrations, and fresh beginnings.</p>
          </div>
          <div class="col-6 col-md-3 col-lg-2 ms-lg-auto">
            <h2 class="footer-heading">Shop Tenda</h2>
            <div class="footer-links">
              <a href="/">Home</a>
              <a href="/shop.html">All products</a>
              <a href="/#about">About Tenda</a>
            </div>
          </div>
          <div class="col-6 col-md-3 col-lg-2">
            <h2 class="footer-heading">Need a hand?</h2>
            <div class="footer-links">
              <a href="/cart.html">Shopping cart</a>
              <a href="/orders.html">Track an order</a>
              <a href="/#contact">Contact us</a>
            </div>
          </div>
        </div>
        <hr class="footer-rule">
        <p class="footer-bottom mb-0">© ${new Date().getFullYear()} Tenda. Thoughtfully chosen, joyfully shared.</p>
      </div>
    </footer>`;
}

function updateCartBadge() {
  const count = getCartCount();
  const badge = document.querySelector('#nav-cart-count');
  const cartLink = document.querySelector('.nav-cart');
  if (badge) {
    badge.textContent = String(count);
  }
  if (cartLink) {
    cartLink.setAttribute('aria-label', `Shopping cart, ${count} items`);
  }
}

export function showToast(message) {
  const toast = document.querySelector('#store-toast');
  if (!toast) {
    console.info(message);
    return;
  }

  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('show'), 2800);
}

renderHeader();
renderFooter();
window.addEventListener('cart:change', updateCartBadge);
window.addEventListener('storage', updateCartBadge);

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
  addNavLink(list, 'Shop', '/shop.html', 'shop');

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
    button.textContent = 'Logout';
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
    addNavLink(list, 'About', '/#about');
    addNavLink(list, 'Contact', '/#contact');
    addNavLink(list, 'Login', '/login.html', 'login');
    addNavLink(list, 'Register', '/register.html', 'register');
  }

  markActivePage(header);
}

function renderHeader() {
  const header = document.querySelector('#site-header');
  if (!header) {
    return;
  }

  header.innerHTML = `
    <div class="top-note">Thoughtful objects for the everyday</div>
    <nav class="navbar navbar-expand-lg site-nav" aria-label="Main navigation">
      <div class="container">
        <a class="navbar-brand" href="/">FORM &amp; FIELD</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#primary-navigation" aria-controls="primary-navigation" aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="primary-navigation">
          <ul class="navbar-nav mx-auto my-3 my-lg-0" id="primary-navigation-items"></ul>
          <a class="nav-cart" href="/cart.html" aria-label="Shopping cart, ${getCartCount()} items">
            <i class="bi bi-bag" aria-hidden="true"></i>
            <span>Cart</span>
            <span class="cart-count" id="nav-cart-count" aria-hidden="true">${getCartCount()}</span>
          </a>
        </div>
      </div>
    </nav>`;

  renderNavigation(null);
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
            <a class="footer-brand" href="/">FORM &amp; FIELD</a>
            <p class="footer-copy mt-3 mb-0">Thoughtful objects for slower mornings, calmer corners, and all the moments in between.</p>
          </div>
          <div class="col-6 col-md-3 col-lg-2 ms-lg-auto">
            <h2 class="footer-heading">Explore</h2>
            <div class="footer-links">
              <a href="/">Home</a>
              <a href="/shop.html">Shop all</a>
              <a href="/#about">Our approach</a>
            </div>
          </div>
          <div class="col-6 col-md-3 col-lg-2">
            <h2 class="footer-heading">Your order</h2>
            <div class="footer-links">
              <a href="/cart.html">Shopping cart</a>
              <a href="mailto:laurablessed244@gmail.com">Email us</a>
            </div>
          </div>
        </div>
        <hr class="footer-rule">
        <p class="footer-bottom mb-0">© ${new Date().getFullYear()} Form &amp; Field. Thoughtfully chosen.</p>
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

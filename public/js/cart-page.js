import { loadProducts, formatPrice } from './catalog.js';
import { getCart, removeFromCart, setCartQuantity } from './cart.js';
import { showToast } from './site.js';

const emptyState = document.querySelector('#cart-empty');
const cartContent = document.querySelector('#cart-content');
const cartItems = document.querySelector('#cart-items');
const cartTotal = document.querySelector('#cart-total');
const itemCount = document.querySelector('#cart-item-count');

function createCartLine(product, quantity) {
  const line = document.createElement('article');
  line.className = 'cart-line';

  const imageLink = document.createElement('a');
  imageLink.href = `/product.html?id=${encodeURIComponent(product.id)}`;
  const image = document.createElement('img');
  image.className = 'cart-line-image';
  image.src = product.image_url;
  image.alt = product.name;
  imageLink.append(image);

  const description = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'cart-line-title';
  const titleLink = document.createElement('a');
  titleLink.href = imageLink.href;
  titleLink.textContent = product.name;
  title.append(titleLink);
  const category = document.createElement('p');
  category.className = 'cart-line-category';
  category.textContent = product.category;
  const unitPrice = document.createElement('p');
  unitPrice.className = 'cart-line-unit';
  unitPrice.textContent = `${formatPrice(product.price)} each`;

  const controls = document.createElement('div');
  controls.className = 'cart-line-controls';
  const quantityControl = document.createElement('div');
  quantityControl.className = 'cart-quantity';

  const decrease = document.createElement('button');
  decrease.type = 'button';
  decrease.setAttribute('aria-label', `Decrease ${product.name} quantity`);
  decrease.textContent = '−';
  decrease.disabled = quantity <= 1;
  decrease.addEventListener('click', () => {
    const result = setCartQuantity(product, quantity - 1);
    if (result.ok) {
      renderCart();
    } else {
      showToast(result.message);
    }
  });

  const currentQuantity = document.createElement('span');
  currentQuantity.textContent = String(quantity);

  const increase = document.createElement('button');
  increase.type = 'button';
  increase.setAttribute('aria-label', `Increase ${product.name} quantity`);
  increase.textContent = '+';
  increase.disabled = quantity >= product.stock_quantity;
  increase.addEventListener('click', () => {
    const result = setCartQuantity(product, quantity + 1);
    if (result.ok) {
      renderCart();
    } else {
      showToast(result.message);
    }
  });

  quantityControl.append(decrease, currentQuantity, increase);
  const remove = document.createElement('button');
  remove.className = 'remove-item';
  remove.type = 'button';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    removeFromCart(product.id);
    renderCart();
  });
  controls.append(quantityControl, remove);
  description.append(title, category, unitPrice, controls);

  const subtotal = document.createElement('p');
  subtotal.className = 'cart-line-total';
  subtotal.textContent = formatPrice(product.price * quantity);
  line.append(imageLink, description, subtotal);
  return line;
}

async function renderCart() {
  try {
    const products = await loadProducts();
    const productById = new Map(products.map((product) => [product.id, product]));
    let items = getCart();

    items.forEach((item) => {
      const product = productById.get(item.id);
      if (!product || product.stock_quantity < 1) {
        removeFromCart(item.id);
      } else if (item.quantity > product.stock_quantity) {
        setCartQuantity(product, product.stock_quantity);
      }
    });

    items = getCart().filter((item) => productById.has(item.id));
    const pricedItems = items.map((item) => ({
      ...item,
      product: productById.get(item.id)
    }));

    cartItems.replaceChildren(...pricedItems.map(({ product, quantity }) => createCartLine(product, quantity)));
    const total = pricedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const count = pricedItems.reduce((sum, item) => sum + item.quantity, 0);
    cartTotal.textContent = formatPrice(total);
    itemCount.textContent = String(count);
    emptyState.classList.toggle('d-none', pricedItems.length > 0);
    cartContent.classList.toggle('d-none', pricedItems.length === 0);
  } catch (error) {
    console.error('Unable to load the cart.', error);
    emptyState.classList.remove('d-none');
    emptyState.textContent = 'Your cart could not be loaded. Please refresh the page to try again.';
  }
}

renderCart();

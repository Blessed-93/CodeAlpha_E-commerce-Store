const CART_STORAGE_KEY = 'form-field-cart';

function readCart() {
  const saved = localStorage.getItem(CART_STORAGE_KEY);
  if (saved === null) {
    return [];
  }

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new TypeError('Saved cart data must be an array.');
    }

    const items = parsed.filter((item) =>
      Number.isInteger(item.id) &&
      item.id > 0 &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0
    );
    if (items.length !== parsed.length) {
      console.warn('Invalid entries were removed from the saved cart.');
      writeCart(items);
    }
    return items;
  } catch (error) {
    console.error('Unable to read the saved cart. Starting with an empty cart.', error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function writeCart(items) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('cart:change'));
}

export function getCart() {
  return readCart();
}

export function getCartCount() {
  return readCart().reduce((count, item) => count + item.quantity, 0);
}

export function resolveCartProducts(products) {
  const productById = new Map(products.map((product) => [product.id, product]));
  const savedItems = getCart();
  const resolvedItems = [];
  const updatedItems = [];
  let changed = false;

  savedItems.forEach((item) => {
    const product = productById.get(item.id);
    if (!product || !Number.isInteger(product.stock_quantity) || product.stock_quantity < 1) {
      changed = true;
      return;
    }

    const quantity = Math.min(item.quantity, product.stock_quantity);
    if (quantity !== item.quantity) {
      changed = true;
    }
    updatedItems.push({ id: item.id, quantity });
    resolvedItems.push({ product, quantity });
  });

  if (changed) {
    writeCart(updatedItems);
  }
  return resolvedItems;
}

export function addToCart(product, quantity = 1) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, message: 'Choose a quantity of at least one.' };
  }
  if (!Number.isInteger(product.stock_quantity) || product.stock_quantity < 1) {
    return { ok: false, message: 'This product is currently out of stock.' };
  }

  const items = readCart();
  const existing = items.find((item) => item.id === product.id);
  const nextQuantity = (existing?.quantity || 0) + quantity;
  if (nextQuantity > product.stock_quantity) {
    return {
      ok: false,
      message: `Only ${product.stock_quantity} of this item are currently available.`
    };
  }

  if (existing) {
    existing.quantity = nextQuantity;
  } else {
    items.push({ id: product.id, quantity });
  }
  writeCart(items);
  return { ok: true, message: `${product.name} added to your cart.` };
}

export function setCartQuantity(product, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, message: 'Quantity must be at least one.' };
  }
  if (quantity > product.stock_quantity) {
    return {
      ok: false,
      message: `Only ${product.stock_quantity} of this item are currently available.`
    };
  }

  const items = readCart();
  const existing = items.find((item) => item.id === product.id);
  if (!existing) {
    return { ok: false, message: 'This item is no longer in your cart.' };
  }

  existing.quantity = quantity;
  writeCart(items);
  return { ok: true };
}

export function removeFromCart(productId) {
  writeCart(readCart().filter((item) => item.id !== productId));
}

export function clearCart() {
  writeCart([]);
}

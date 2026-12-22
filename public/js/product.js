import { ApiError, apiRequest } from './api.js';
import { loadProduct, formatPrice } from './catalog.js';
import { addToCart } from './cart.js';
import { redirectToLogin } from './auth-page.js';
import { showToast } from './site.js';

const detail = document.querySelector('#product-detail');
const errorMessage = document.querySelector('#product-error');
const breadcrumb = document.querySelector('#breadcrumb-product');
const productId = Number(new URLSearchParams(window.location.search).get('id'));

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('d-none');
}

function showReviewFeedback(section, message, isError = false) {
  const feedback = section.querySelector('.review-feedback');
  feedback.className = `alert review-feedback ${isError ? 'alert-danger' : 'alert-success'}`;
  feedback.textContent = message;
}

function createReviewCard(review) {
  const card = document.createElement('article');
  card.className = 'review-card';
  const header = document.createElement('div');
  header.className = 'review-card-header';

  const verified = document.createElement('span');
  verified.className = 'review-verified';
  verified.textContent = 'Verified buyer';
  const date = document.createElement('time');
  const createdAt = new Date(review.createdAt);
  date.dateTime = createdAt.toISOString();
  date.textContent = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(createdAt);
  header.append(verified, date);

  const rating = document.createElement('p');
  rating.className = 'review-stars';
  rating.setAttribute('aria-label', `${review.rating} out of 5 stars`);
  rating.textContent = `${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}`;

  const text = document.createElement('p');
  text.className = 'review-text';
  text.textContent = review.reviewText;
  card.append(header, rating, text);
  return card;
}

function createReviewForm(productId, section) {
  const form = document.createElement('form');
  form.className = 'review-form';

  const ratingLabel = document.createElement('label');
  ratingLabel.className = 'form-label';
  ratingLabel.htmlFor = 'review-rating';
  ratingLabel.textContent = 'Your rating';
  const ratingSelect = document.createElement('select');
  ratingSelect.className = 'form-select';
  ratingSelect.id = 'review-rating';
  ratingSelect.name = 'rating';
  ratingSelect.required = true;
  const ratingPlaceholder = document.createElement('option');
  ratingPlaceholder.value = '';
  ratingPlaceholder.textContent = 'Select a rating';
  ratingPlaceholder.selected = true;
  ratingSelect.append(ratingPlaceholder);
  for (let value = 5; value >= 1; value -= 1) {
    const option = document.createElement('option');
    option.value = String(value);
    option.textContent = `${value} ${value === 1 ? 'star' : 'stars'}`;
    ratingSelect.append(option);
  }

  const textLabel = document.createElement('label');
  textLabel.className = 'form-label';
  textLabel.htmlFor = 'review-text';
  textLabel.textContent = 'Your review';
  const textArea = document.createElement('textarea');
  textArea.className = 'form-control';
  textArea.id = 'review-text';
  textArea.name = 'reviewText';
  textArea.rows = 4;
  textArea.minLength = 10;
  textArea.maxLength = 2000;
  textArea.required = true;

  const submit = document.createElement('button');
  submit.className = 'btn btn-brand';
  submit.type = 'submit';
  submit.textContent = 'Submit review';

  form.append(
    ratingLabel,
    ratingSelect,
    textLabel,
    textArea,
    submit
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      return;
    }

    submit.disabled = true;
    try {
      await apiRequest(`/api/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        body: {
          rating: Number(ratingSelect.value),
          reviewText: textArea.value
        }
      });
      form.reset();
      showReviewFeedback(section, 'Thanks for sharing your review.');
      try {
        await loadReviews(productId, section);
      } catch (error) {
        console.error('Your review was submitted, but reviews could not be refreshed.', error);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        redirectToLogin();
        return;
      }
      showReviewFeedback(section, error.message, true);
    } finally {
      submit.disabled = false;
    }
  });
  return form;
}

function createReviewSection() {
  const section = document.createElement('section');
  section.className = 'product-reviews';
  section.setAttribute('aria-labelledby', 'reviews-heading');

  const header = document.createElement('div');
  header.className = 'review-section-heading';
  const heading = document.createElement('h2');
  heading.id = 'reviews-heading';
  heading.textContent = 'Customer reviews';
  const summary = document.createElement('p');
  summary.className = 'review-summary';
  header.append(heading, summary);

  const feedback = document.createElement('p');
  feedback.className = 'alert d-none review-feedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  const list = document.createElement('div');
  list.className = 'review-list';
  const access = document.createElement('div');
  access.className = 'review-access';

  section.append(header, feedback, list, access);
  return section;
}

async function loadReviews(productId, section) {
  const data = await apiRequest(`/api/products/${encodeURIComponent(productId)}/reviews`);
  const summary = section.querySelector('.review-summary');
  summary.textContent = data.reviewCount === 0
    ? 'No reviews yet'
    : `${data.averageRating.toFixed(1)} out of 5 · ${data.reviewCount} ${data.reviewCount === 1 ? 'review' : 'reviews'}`;

  const list = section.querySelector('.review-list');
  if (data.reviews.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'review-empty';
    empty.textContent = 'There are no reviews for this product yet.';
    list.replaceChildren(empty);
  } else {
    list.replaceChildren(...data.reviews.map(createReviewCard));
  }

  const access = section.querySelector('.review-access');
  access.replaceChildren();
  if (data.canReview) {
    const heading = document.createElement('h3');
    heading.textContent = 'Share your experience';
    access.append(heading, createReviewForm(productId, section));
  } else {
    const message = document.createElement('p');
    message.className = 'review-access-message';
    if (data.hasReviewed) {
      message.textContent = 'You have already reviewed this product.';
    } else if (data.isSignedIn) {
      message.textContent = 'Reviews are available after you complete an order for this product.';
    } else {
      message.textContent = 'Reviews are available to signed-in customers who complete an order for this product.';
      const signIn = document.createElement('a');
      signIn.href = `/login.html?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`;
      signIn.textContent = 'Sign in to your account';
      message.append(' ', signIn, '.');
    }
    access.append(message);
  }
}

if (!Number.isSafeInteger(productId) || productId < 1) {
  showError('We could not find that product. Browse the shop to see the collection.');
} else {
  loadProduct(productId)
    .then((product) => {
      document.title = `${product.name} — Tenda`;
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
      stock.textContent = product.stock_quantity === 0
        ? '0 left in stock'
        : product.stock_quantity <= 5
          ? `Only ${product.stock_quantity} left in stock`
          : `${product.stock_quantity} left in stock`;
      stock.classList.toggle('stock-low', product.stock_quantity > 0 && product.stock_quantity <= 5);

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
      const reviews = createReviewSection();
      detail.append(row, reviews);
      loadReviews(product.id, reviews).catch((error) => {
        console.error('Unable to load product reviews.', error);
        showReviewFeedback(reviews, 'Reviews could not be loaded. Please try again later.', true);
      });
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

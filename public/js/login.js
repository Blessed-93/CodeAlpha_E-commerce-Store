import { apiRequest } from './api.js';
import { getSafeReturnTo } from './auth-page.js';

const form = document.querySelector('#login-form');
const message = document.querySelector('#login-message');
const submitButton = form.querySelector('button[type="submit"]');

function showMessage(text, isError = true) {
  message.textContent = text;
  message.className = isError ? 'alert alert-danger' : 'alert alert-success';
}

if (new URLSearchParams(window.location.search).get('registered') === '1') {
  showMessage('Your account is ready. Sign in to continue.', false);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  submitButton.disabled = true;
  message.classList.add('d-none');
  try {
    const formData = new FormData(form);
    await apiRequest('/api/auth/login', {
      method: 'POST',
      body: {
        email: formData.get('email'),
        password: formData.get('password'),
        rememberMe: formData.get('rememberMe') === 'on'
      }
    });
    const returnTo = new URLSearchParams(window.location.search).get('returnTo');
    window.location.replace(getSafeReturnTo(returnTo));
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

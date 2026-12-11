import { apiRequest } from './api.js';

const form = document.querySelector('#reset-form');
const message = document.querySelector('#reset-message');
const submitButton = form.querySelector('button[type="submit"]');
const token = new URLSearchParams(window.location.search).get('token');

window.history.replaceState(null, '', window.location.pathname);

function showMessage(text, isError = true) {
  message.textContent = text;
  message.className = isError ? 'alert alert-danger' : 'alert alert-success';
}

if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
  form.classList.add('d-none');
  showMessage('This password reset link is invalid or has expired.');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!token || !form.reportValidity()) {
    return;
  }

  submitButton.disabled = true;
  message.classList.add('d-none');
  try {
    const formData = new FormData(form);
    const result = await apiRequest('/api/auth/password-reset/complete', {
      method: 'POST',
      body: {
        token,
        password: formData.get('password'),
        confirmPassword: formData.get('confirmPassword')
      }
    });
    form.classList.add('d-none');
    showMessage(result.message, false);
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

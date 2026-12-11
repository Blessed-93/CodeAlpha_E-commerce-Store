import { apiRequest } from './api.js';

const form = document.querySelector('#forgot-form');
const message = document.querySelector('#forgot-message');
const submitButton = form.querySelector('button[type="submit"]');

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? 'alert alert-danger' : 'alert alert-success';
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
    const result = await apiRequest('/api/auth/password-reset/request', {
      method: 'POST',
      body: { email: formData.get('email') }
    });
    showMessage(result.message);
    form.reset();
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

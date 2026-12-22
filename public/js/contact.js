import { apiRequest } from './api.js';

const form = document.querySelector('#contact-form');
const statusMessage = document.querySelector('#contact-status');
const submitButton = document.querySelector('#contact-submit');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  submitButton.disabled = true;
  statusMessage.className = 'alert d-none mb-0';

  try {
    const formData = new FormData(form);
    const result = await apiRequest('/api/contact', {
      method: 'POST',
      body: {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        message: formData.get('message')
      }
    });
    statusMessage.textContent = result.message;
    statusMessage.className = 'alert alert-success mb-0';
    form.reset();
  } catch (error) {
    statusMessage.textContent = error.message;
    statusMessage.className = 'alert alert-danger mb-0';
  } finally {
    submitButton.disabled = false;
  }
});

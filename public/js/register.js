import { apiRequest } from './api.js';

const form = document.querySelector('#register-form');
const message = document.querySelector('#register-message');
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  message.classList.add('d-none');
  submitButton.disabled = true;
  try {
    const formData = new FormData(form);
    await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        password: formData.get('password'),
        confirmPassword: formData.get('confirmPassword')
      }
    });
    window.location.replace('/login.html?registered=1');
  } catch (error) {
    message.textContent = error.message;
    message.classList.remove('d-none');
  } finally {
    submitButton.disabled = false;
  }
});

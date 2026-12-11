import { ApiError, apiRequest } from './api.js';
import { redirectToLogin, requireUser } from './auth-page.js';

const accountContent = document.querySelector('#account-content');
const accountError = document.querySelector('#account-error');
const profileForm = document.querySelector('#profile-form');
const passwordForm = document.querySelector('#password-form');

function showStatus(element, text, isError = false) {
  element.textContent = text;
  element.className = isError ? 'alert alert-danger' : 'alert alert-success';
}

async function loadProfile() {
  const user = await requireUser();
  if (!user) {
    return;
  }

  const profile = await apiRequest('/api/account');
  profileForm.elements.fullName.value = profile.user.fullName;
  profileForm.elements.email.value = profile.user.email;
  profileForm.elements.phone.value = profile.user.phone;
  accountContent.classList.remove('d-none');
}

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!profileForm.reportValidity()) {
    return;
  }

  const status = document.querySelector('#profile-message');
  try {
    const formData = new FormData(profileForm);
    const result = await apiRequest('/api/account', {
      method: 'PATCH',
      body: {
        fullName: formData.get('fullName'),
        phone: formData.get('phone')
      }
    });
    profileForm.elements.fullName.value = result.user.fullName;
    profileForm.elements.phone.value = result.user.phone;
    showStatus(status, 'Your details have been updated.');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirectToLogin();
      return;
    }
    showStatus(status, error.message, true);
  }
});

passwordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!passwordForm.reportValidity()) {
    return;
  }

  const status = document.querySelector('#password-message');
  const formData = new FormData(passwordForm);
  if (formData.get('newPassword') !== formData.get('confirmPassword')) {
    showStatus(status, 'Passwords do not match.', true);
    return;
  }

  try {
    await apiRequest('/api/account/password', {
      method: 'PATCH',
      body: {
        currentPassword: formData.get('currentPassword'),
        newPassword: formData.get('newPassword'),
        confirmPassword: formData.get('confirmPassword')
      }
    });
    passwordForm.reset();
    showStatus(status, 'Your password has been updated.');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirectToLogin();
      return;
    }
    showStatus(status, error.message, true);
  }
});

loadProfile().catch((error) => {
  if (error instanceof ApiError && error.status === 401) {
    redirectToLogin();
    return;
  }
  accountError.textContent = error.message;
  accountError.classList.remove('d-none');
});

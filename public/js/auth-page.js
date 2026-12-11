import { apiRequest } from './api.js';

export function getSafeReturnTo(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/';
  }

  const destination = new URL(value, window.location.origin);
  if (destination.origin !== window.location.origin) {
    return '/';
  }
  return `${destination.pathname}${destination.search}${destination.hash}`;
}

export function redirectToLogin() {
  const returnTo = `${window.location.pathname}${window.location.search}`;
  window.location.replace(`/login.html?returnTo=${encodeURIComponent(returnTo)}`);
}

export async function requireUser() {
  const { user } = await apiRequest('/api/auth/me');
  if (!user) {
    redirectToLogin();
    return null;
  }
  return user;
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    requireUser().catch((error) => console.error('Unable to verify the current session.', error));
  }
});

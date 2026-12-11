export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function readResponse(response) {
  const text = await response.text();
  let payload = {};

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error('The server returned an invalid response.');
    }
  }

  if (!response.ok) {
    throw new ApiError(payload.error || 'The request could not be completed.', response.status, payload.details);
  }
  return payload;
}

async function getCsrfToken() {
  const response = await fetch('/api/auth/csrf-token', {
    credentials: 'same-origin'
  });
  const payload = await readResponse(response);
  if (typeof payload.csrfToken !== 'string' || payload.csrfToken.length === 0) {
    throw new Error('The security token could not be retrieved.');
  }
  return payload.csrfToken;
}

export async function apiRequest(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  const requestOptions = {
    ...options,
    method,
    headers,
    credentials: 'same-origin'
  };

  if (options.body !== undefined && typeof options.body !== 'string') {
    headers.set('Content-Type', 'application/json');
    requestOptions.body = JSON.stringify(options.body);
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers.set('X-CSRF-Token', await getCsrfToken());
  }

  const response = await fetch(url, requestOptions);
  return readResponse(response);
}

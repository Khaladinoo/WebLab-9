// Base API URL loaded from Vite environment variables
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Module-level token and unauthorized callback so the token is ready before the first request on reload
let authToken = null;
let onUnauthorizedCallback = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

// Shared HTTP request helper handling Bearer token injection, 401 session expiry, abort signals, and validation details
export async function apiRequest(path, options = {}) {
  const { headers: customHeaders, body, ...restOptions } = options;
  const sentToken = authToken;

  const config = {
    ...restOptions,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
      ...customHeaders,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };

  const response = await fetch(`${API_URL}${path}`, config);

  // Trigger session expiration handler if API returns 401 while a token was sent
  if (response.status === 401 && sentToken && typeof onUnauthorizedCallback === 'function') {
    onUnauthorizedCallback();
  }

  if (response.status === 204) {
    return { data: null, totalCount: null };
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || 'Request failed');
    error.status = response.status;
    error.details = Array.isArray(data.details) ? data.details : [];
    throw error;
  }

  const totalHeader = response.headers.get('X-Total-Count');
  const totalCount = totalHeader !== null ? Number(totalHeader) : null;

  return { data, totalCount };
}
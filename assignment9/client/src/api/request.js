// Base API URL loaded from Vite environment variables
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Shared HTTP request helper handling JSON parsing, abort signals, headers, and detailed validation errors
export async function apiRequest(path, options = {}) {
  const { headers: customHeaders, body, ...restOptions } = options;

  const config = {
    ...restOptions,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...customHeaders,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };

  const response = await fetch(`${API_URL}${path}`, config);

  // Handle 204 No Content responses (e.g., DELETE)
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
import { apiRequest } from './request.js';

// Fetch paginated, filtered, and sorted books along with X-Total-Count
export async function fetchBooks(params = {}, signal) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  const path = queryString ? `/api/books?${queryString}` : '/api/books';

  return apiRequest(path, { signal });
}

// Fetch live reading statistics
export async function fetchStats(signal) {
  const { data } = await apiRequest('/api/stats', { signal });
  return data;
}

// Create a new book entry
export async function createBook(bookData) {
  const { data } = await apiRequest('/api/books', {
    method: 'POST',
    body: bookData,
  });
  return data;
}

// Fully replace an existing book record
export async function updateBook(id, bookData) {
  const { data } = await apiRequest(`/api/books/${id}`, {
    method: 'PUT',
    body: bookData,
  });
  return data;
}

// Partially update a book (e.g., toggling read status or changing rating)
export async function patchBook(id, updates) {
  const { data } = await apiRequest(`/api/books/${id}`, {
    method: 'PATCH',
    body: updates,
  });
  return data;
}

// Delete a book by ID
export async function deleteBook(id) {
  await apiRequest(`/api/books/${id}`, {
    method: 'DELETE',
  });
}
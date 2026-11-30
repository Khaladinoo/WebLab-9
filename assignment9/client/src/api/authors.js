import { apiRequest } from './request.js';

// Fetch all authors sorted alphabetically by name
export async function fetchAuthors(signal) {
  const { data } = await apiRequest('/api/authors', { signal });
  return data;
}

// Create a new author record
export async function createAuthor(authorData) {
  const { data } = await apiRequest('/api/authors', {
    method: 'POST',
    body: authorData,
  });
  return data;
}

// Delete an author by ID (throws 409 if the author still has books)
export async function deleteAuthor(id) {
  await apiRequest(`/api/authors/${id}`, {
    method: 'DELETE',
  });
}
import { useState, useEffect } from 'react';

const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

// Form component for creating or editing a book, including author selection, comma-separated tags, and validation details
export default function BookForm({ authors, editingBook, onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [authorId, setAuthorId] = useState('');
  const [year, setYear] = useState('');
  const [genre, setGenre] = useState('other');
  const [read, setRead] = useState(false);
  const [rating, setRating] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState([]);

  // Populate form fields when editing an existing book, or reset for creating a new one
  useEffect(() => {
    setError(null);
    setErrorDetails([]);
    if (editingBook) {
      setTitle(editingBook.title || '');
      setAuthorId(editingBook.author?.id || editingBook.author || '');
      setYear(editingBook.year ?? '');
      setGenre(editingBook.genre || 'other');
      setRead(Boolean(editingBook.read));
      setRating(editingBook.rating ?? '');
      setTagsInput(Array.isArray(editingBook.tags) ? editingBook.tags.join(', ') : '');
    } else {
      setTitle('');
      setAuthorId(authors.length > 0 ? authors[0].id : '');
      setYear('');
      setGenre('other');
      setRead(false);
      setRating('');
      setTagsInput('');
    }
  }, [editingBook, authors]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setErrorDetails([]);

    // Convert comma-separated tags string into an array of trimmed strings
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const payload = {
      title,
      author: authorId,
      year: year === '' ? undefined : Number(year),
      genre,
      read,
      rating: read && rating !== '' ? Number(rating) : null,
      tags: parsedTags,
    };

    try {
      await onSubmit(payload, editingBook?.id);
      if (!editingBook) {
        setTitle('');
        setYear('');
        setGenre('other');
        setRead(false);
        setRating('');
        setTagsInput('');
      }
    } catch (err) {
      setError(err.message || 'Failed to save book');
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem' }}
    >
      <h3 style={{ marginTop: 0 }}>{editingBook ? 'Edit Book' : 'Add New Book'}</h3>

      {/* Display main server error message and validation details array */}
      {error && (
        <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          <strong>{error}</strong>
          {errorDetails.length > 0 && (
            <ul style={{ margin: '0.4rem 0 0 1.25rem', padding: 0 }}>
              {errorDetails.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
        <div>
          <label>
            Title *
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
              style={{ width: '100%', boxSizing: 'border-box' }}
            />
          </label>
        </div>

        <div>
          <label>
            Author *
            <select
              value={authorId}
              onChange={(e) => setAuthorId(e.target.value)}
              disabled={submitting}
              style={{ width: '100%', boxSizing: 'border-box' }}
            >
              <option value="">-- Select Author --</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <label>
            Year *
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              disabled={submitting}
              style={{ width: '100%', boxSizing: 'border-box' }}
            />
          </label>
        </div>

        <div>
          <label>
            Genre
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              disabled={submitting}
              style={{ width: '100%', boxSizing: 'border-box' }}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <label>
            Tags (comma-separated, max 5)
            <input
              type="text"
              placeholder="e.g. sci-fi, classic"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              disabled={submitting}
              style={{ width: '100%', boxSizing: 'border-box' }}
            />
          </label>
        </div>
      </div>

      <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <label>
          <input
            type="checkbox"
            checked={read}
            disabled={submitting}
            onChange={(e) => {
              const checked = e.target.checked;
              setRead(checked);
              if (!checked) setRating('');
            }}
          />{' '}
          Read
        </label>

        {read && (
          <label>
            Rating:{' '}
            <select value={rating} onChange={(e) => setRating(e.target.value)} disabled={submitting}>
              <option value="">No rating</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
          {editingBook && (
            <button type="button" onClick={onCancel} disabled={submitting}>
              Cancel
            </button>
          )}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : editingBook ? 'Save Changes' : 'Add Book'}
          </button>
        </div>
      </div>
    </form>
  );
}
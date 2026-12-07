import { useState, useEffect, useCallback } from 'react';
import {
  fetchBooks,
  fetchStats,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
} from '../api/books.js';
import { fetchAuthors, createAuthor, deleteAuthor } from '../api/authors.js';
import { useAuth } from '../AuthContext.jsx';
import StatsPanel from '../components/StatsPanel.jsx';
import BookForm from '../components/BookForm.jsx';
import BookItem from '../components/BookItem.jsx';

const PAGE_LIMIT = 5;

export default function BooksPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [books, setBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);

  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [editingBook, setEditingBook] = useState(null);

  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorBorn, setNewAuthorBorn] = useState('');
  const [authorBusy, setAuthorBusy] = useState(false);
  const [authorError, setAuthorError] = useState(null);

  const loadAuthorsAndStats = useCallback(async (signal) => {
    const [authorsData, statsData] = await Promise.all([
      fetchAuthors(signal),
      fetchStats(signal),
    ]);
    setAuthors(authorsData);
    setStats(statsData);
  }, []);

  const loadBooks = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const { data, totalCount } = await fetchBooks(
          {
            q: q.trim(),
            genre,
            read: readFilter,
            author: authorFilter,
            sort,
            order,
            limit: PAGE_LIMIT,
            page,
          },
          signal
        );
        setBooks(data);
        setTotalBooks(totalCount ?? data.length);
      } catch (err) {
        if (err.name !== 'AbortError' && err.status !== 401) {
          setError(err.message || 'Failed to load books');
        }
      } finally {
        setLoading(false);
      }
    },
    [q, genre, readFilter, authorFilter, sort, order, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAuthorsAndStats(controller.signal).catch((err) => {
      if (err.name !== 'AbortError' && err.status !== 401) {
        setError(err.message || 'Failed to load initial data');
      }
    });
    return () => controller.abort();
  }, [loadAuthorsAndStats]);

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(controller.signal);
    return () => controller.abort();
  }, [loadBooks]);

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  async function handleAddAuthor(e) {
    e.preventDefault();
    setAuthorBusy(true);
    setAuthorError(null);
    try {
      const payload = {
        name: newAuthorName,
        ...(newAuthorBorn !== '' ? { born: Number(newAuthorBorn) } : {}),
      };
      await createAuthor(payload);
      setNewAuthorName('');
      setNewAuthorBorn('');
      await loadAuthorsAndStats();
    } catch (err) {
      const detailsText = err.details?.length ? `: ${err.details.join(', ')}` : '';
      setAuthorError(`${err.message}${detailsText}`);
    } finally {
      setAuthorBusy(false);
    }
  }

  async function handleDeleteAuthor(id) {
    setAuthorBusy(true);
    setAuthorError(null);
    try {
      await deleteAuthor(id);
      if (authorFilter === id) {
        setAuthorFilter('');
        setPage(1);
      }
      await loadAuthorsAndStats();
    } catch (err) {
      setAuthorError(err.message || 'Failed to delete author');
    } finally {
      setAuthorBusy(false);
    }
  }

  async function handleSaveBook(payload, id) {
    if (id) {
      await updateBook(id, payload);
      setEditingBook(null);
    } else {
      await createBook(payload);
    }
    await Promise.all([loadBooks(), loadAuthorsAndStats()]);
  }

  async function handleToggleRead(book) {
    setBusy(true);
    setError(null);
    try {
      await patchBook(book.id, { read: !book.read });
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError(err.message || 'Failed to update book');
    } finally {
      setBusy(false);
    }
  }

  async function handleRateBook(id, rating) {
    setBusy(true);
    setError(null);
    try {
      await patchBook(id, { rating });
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError(err.message || 'Failed to update rating');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteBook(id) {
    setBusy(true);
    setError(null);
    try {
      await deleteBook(id);
      if (editingBook?.id === id) {
        setEditingBook(null);
      }
      if (books.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
        await loadAuthorsAndStats();
      } else {
        await Promise.all([loadBooks(), loadAuthorsAndStats()]);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete book');
    } finally {
      setBusy(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalBooks / PAGE_LIMIT));

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem', fontFamily: 'system-ui, sans-serif' }}>
      {/* Top header displaying signed-in user email, role badge, and log out button */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <h1 style={{ margin: 0 }}>Reading List</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span>
            Signed in as <strong>{user?.email}</strong>{' '}
            <span
              style={{
                backgroundColor: isAdmin ? '#fef3c7' : '#e0f2fe',
                color: isAdmin ? '#92400e' : '#075985',
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: 'bold',
              }}
            >
              {user?.role}
            </span>
          </span>
          <button type="button" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      {/* Per-user library statistics */}
      {stats && <StatsPanel stats={stats} />}

      {/* Shared authors section (all users can add; delete buttons appear only for admin) */}
      <section style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem' }}>
        <h3 style={{ marginTop: 0 }}>Shared Authors</h3>

        {authorError && (
          <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '0.6rem', borderRadius: '6px', marginBottom: '0.75rem' }}>
            {authorError}
          </div>
        )}

        <form onSubmit={handleAddAuthor} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <input
            type="text"
            placeholder="Author name *"
            value={newAuthorName}
            onChange={(e) => setNewAuthorName(e.target.value)}
            disabled={authorBusy}
          />
          <input
            type="number"
            placeholder="Birth year (optional)"
            value={newAuthorBorn}
            onChange={(e) => setNewAuthorBorn(e.target.value)}
            disabled={authorBusy}
          />
          <button type="submit" disabled={authorBusy}>
            {authorBusy ? 'Adding...' : 'Add Author'}
          </button>
        </form>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {authors.map((a) => (
            <span
              key={a.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                border: '1px solid #ccc',
                borderRadius: '6px',
                padding: '0.25rem 0.6rem',
                fontSize: '0.9rem',
              }}
            >
              {a.name} {a.born ? `(${a.born})` : ''}
              {isAdmin && (
                <button
                  type="button"
                  disabled={authorBusy}
                  onClick={() => handleDeleteAuthor(a.id)}
                  title="Delete author (Admin only)"
                  style={{ cursor: 'pointer', color: '#b91c1c', border: 'none', background: 'transparent', fontWeight: 'bold' }}
                >
                  &times;
                </button>
              )}
            </span>
          ))}
        </div>
      </section>

      {/* Add / Edit book form */}
      <BookForm
        authors={authors}
        editingBook={editingBook}
        onSubmit={handleSaveBook}
        onCancel={() => setEditingBook(null)}
      />

      {/* Search, filter, and sort toolbar */}
      <section style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Search title..."
          value={q}
          onChange={(e) => updateFilter(setQ, e.target.value)}
        />

        <select value={authorFilter} onChange={(e) => updateFilter(setAuthorFilter, e.target.value)}>
          <option value="">All Authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select value={genre} onChange={(e) => updateFilter(setGenre, e.target.value)}>
          <option value="">All Genres</option>
          <option value="fiction">Fiction</option>
          <option value="non-fiction">Non-Fiction</option>
          <option value="science">Science</option>
          <option value="history">History</option>
          <option value="fantasy">Fantasy</option>
          <option value="other">Other</option>
        </select>

        <select value={readFilter} onChange={(e) => updateFilter(setReadFilter, e.target.value)}>
          <option value="">All Statuses</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>

        <select value={sort} onChange={(e) => updateFilter(setSort, e.target.value)}>
          <option value="createdAt">Sort: Date Added</option>
          <option value="title">Sort: Title</option>
          <option value="year">Sort: Year</option>
          <option value="rating">Sort: Rating</option>
        </select>

        <select value={order} onChange={(e) => updateFilter(setOrder, e.target.value)}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </section>

      {/* Global error banner */}
      {error && (
        <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* Owner-scoped books list */}
      {loading ? (
        <p>Loading books...</p>
      ) : books.length === 0 ? (
        <p>No books match your filters.</p>
      ) : (
        <div>
          {books.map((book) => (
            <BookItem
              key={book.id}
              book={book}
              busy={busy}
              onToggleRead={handleToggleRead}
              onRate={handleRateBook}
              onEdit={setEditingBook}
              onDelete={handleDeleteBook}
            />
          ))}
        </div>
      )}

      {/* Pagination controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          Previous
        </button>
        <span>
          Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalBooks} total books)
        </span>
        <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
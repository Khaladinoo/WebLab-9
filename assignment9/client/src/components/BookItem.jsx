// Displays an individual book card with populated author name, tags, status toggle, rating selector, edit, and delete controls
export default function BookItem({ book, onToggleRead, onRate, onEdit, onDelete, busy }) {
  return (
    <div style={{ border: '1px solid #ccc', borderRadius: '8px', padding: '1rem', marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
        <div>
          <h3 style={{ margin: '0 0 0.25rem 0' }}>{book.title}</h3>
          <p style={{ margin: '0 0 0.5rem 0', color: '#555' }}>
            by <strong>{book.author?.name || 'Unknown Author'}</strong> ({book.year}) &middot;{' '}
            <span style={{ textTransform: 'capitalize' }}>{book.genre}</span>
          </p>

          {/* Render tags if present */}
          {Array.isArray(book.tags) && book.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
              {book.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    backgroundColor: '#eef2ff',
                    color: '#3730a3',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" disabled={busy} onClick={() => onToggleRead(book)}>
            {book.read ? 'Mark Unread' : 'Mark Read'}
          </button>
          <button type="button" disabled={busy} onClick={() => onEdit(book)}>
            Edit
          </button>
          <button type="button" disabled={busy} onClick={() => onDelete(book.id)}>
            Delete
          </button>
        </div>
      </div>

      {/* Rating selector (enabled only when book is marked as read) */}
      <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>Status: <strong>{book.read ? 'Read' : 'Unread'}</strong></span>
        {book.read && (
          <label style={{ marginLeft: '1rem' }}>
            Rating:{' '}
            <select
              disabled={busy}
              value={book.rating ?? ''}
              onChange={(e) => {
                const val = e.target.value === '' ? null : Number(e.target.value);
                onRate(book.id, val);
              }}
            >
              <option value="">No rating</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}
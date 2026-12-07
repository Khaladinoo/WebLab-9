import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
    const {user, token, login, register, sessionMessage, clearSessionMessage } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState([]);

  const destination = location.state?.from?.pathname || '/books';
  if (token && user) {
    return <Navigate to={destination} replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError(null);
    setErrorDetails([]);
    clearSessionMessage();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setErrorDetails([]);
    clearSessionMessage();

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password);
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed');
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: '420px', margin: '3rem auto', padding: '1.5rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ marginTop: 0 }}>Reading List</h1>

      {/* Mode toggle buttons (Sign In vs. Create Account) */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => switchMode('login')}
          disabled={submitting}
          style={{
            flex: 1,
            padding: '0.5rem',
            fontWeight: mode === 'login' ? 'bold' : 'normal',
            backgroundColor: mode === 'login' ? '#e0e7ff' : '#f3f4f6',
            color: '#1e293b',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode('register')}
          disabled={submitting}
          style={{
            flex: 1,
            padding: '0.5rem',
            fontWeight: mode === 'register' ? 'bold' : 'normal',
            backgroundColor: mode === 'register' ? '#e0e7ff' : '#f3f4f6',
            color: '#1e293b',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Create Account
        </button>
      </div>

      {/* Session expiration warning banner (shown after a 401 redirect) */}
      {sessionMessage && (
        <div style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {sessionMessage}
        </div>
      )}

      {/* Server error banner with optional field-level validation details */}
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

      {/* Credentials form with disabled inputs and submit button during active requests */}
      <form
        onSubmit={handleSubmit}
        style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
      >
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
          {mode === 'login' ? 'Sign In to Your Library' : 'Create a New Account'}
        </h2>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            required
            style={{ width: '100%', boxSizing: 'border-box', marginTop: '0.25rem', padding: '0.45rem' }}
          />
        </label>

        <label>
          Password {mode === 'register' && <small style={{ color: '#555' }}>(8–72 characters)</small>}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            required
            style={{ width: '100%', boxSizing: 'border-box', marginTop: '0.25rem', padding: '0.45rem' }}
          />
        </label>

        <button type="submit" disabled={submitting} style={{ padding: '0.6rem', cursor: 'pointer' }}>
          {submitting
            ? mode === 'login'
              ? 'Signing in...'
              : 'Creating account...'
            : mode === 'login'
            ? 'Sign In'
            : 'Register'}
        </button>
      </form>
    </div>
  );
}
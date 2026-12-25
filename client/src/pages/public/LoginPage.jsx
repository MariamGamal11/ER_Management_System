import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Admin', username: 'admin.youssef' },
  { role: 'Doctor', username: 'dr.ahmed' },
  { role: 'Nurse', username: 'nurse.mona' },
  { role: 'Receptionist', username: 'rec.omar' },
];

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function doLogin(u, p) {
    setError('');
    setSubmitting(true);
    try {
      await login(u, p);
      navigate('/portal');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    doLogin(username, password);
  }

  return (
    <section
      style={{
        background: '#ffffff',
        minHeight: 'calc(100vh - 84px)',
        display: 'flex',
        alignItems: 'center',
        padding: '32px 0 56px',
      }}
    >
      <div className="container login-split-grid">
        {/* Left: Clean Unboxed Login Form */}
        <div className="hero-float-1" style={{ maxWidth: 420, width: '100%' }}>
          <span className="badge badge-red" style={{ marginBottom: 14 }}>
            Staff Portal
          </span>
          <h1
            style={{
              fontSize: 'clamp(34px, 3.4vw, 44px)',
              fontWeight: 800,
              color: '#09227d',
              marginBottom: 10,
            }}
          >
            Emergency Staff Login
          </h1>
          <p style={{ fontSize: 15.5, color: '#6c757d', margin: '0 0 28px' }}>
            Sign in with your hospital account to access your role workspace.
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field">
              <label>Username</label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. dr.ahmed"
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (demo: demo123)"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 6, padding: '14px 24px' }}
            >
              <LogIn size={17} /> {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#6c757d', marginBottom: 10 }}>
              Quick Demo Sign-In (Password: <code>demo123</code>)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => doLogin(acc.username, 'demo123')}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--color-border)',
                    background: '#f5f7ff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#09227d' }}>{acc.role}</div>
                  <div style={{ fontSize: 12, color: '#6c757d' }}>{acc.username}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Large Frameless Illustration (> 60% width) */}
        <div
          className="hero-float-2"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
          }}
        >
          <img
            src="/images/login-illustration.svg"
            alt="Emergency medical response illustration"
            style={{
              width: '100%',
              maxWidth: 740,
              height: 'auto',
              display: 'block',
              objectFit: 'contain',
            }}
          />
        </div>
      </div>
    </section>
  );
}

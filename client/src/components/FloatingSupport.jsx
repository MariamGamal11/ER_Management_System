import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, X, ArrowUp } from 'lucide-react';

export default function FloatingSupport() {
  const [open, setOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 640 : true
  );

  return (
    <>
      {open ? (
        <div
          className="page-enter"
          style={{
            position: 'fixed',
            bottom: 24,
            left: 24,
            zIndex: 45,
            background: '#ffffff',
            border: '1px solid var(--color-border)',
            borderRadius: 18,
            padding: '18px 20px',
            boxShadow: '0 14px 34px rgba(18, 29, 53, 0.14)',
            width: 240,
            maxWidth: 'calc(100vw - 96px)',
          }}
        >
          <button
            onClick={() => setOpen(false)}
            aria-label="Close help card"
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              background: 'transparent',
              border: 'none',
              color: '#6c757d',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <X size={16} />
          </button>
          <div
            style={{
              fontFamily: 'var(--font-heading)',
              fontWeight: 700,
              fontSize: 15,
              color: '#121d35',
              marginBottom: 4,
            }}
          >
            Have questions?
          </div>
          <div style={{ fontSize: 13.5, color: '#6c757d', marginBottom: 14 }}>
            Feel free to open a support ticket here!
          </div>
          <Link to="/contact" className="btn btn-accent btn-sm" style={{ width: '100%' }}>
            <HelpCircle size={15} />
            Ask a Question
          </Link>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open support widget"
          style={{
            position: 'fixed',
            bottom: 24,
            left: 24,
            zIndex: 45,
            width: 48,
            height: 48,
            borderRadius: '50%',
            background: '#dc0100',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 20px rgba(220, 1, 0, 0.35)',
          }}
        >
          <HelpCircle size={22} />
        </button>
      )}

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 45,
          width: 46,
          height: 46,
          borderRadius: '50%',
          background: '#dc0100',
          color: '#fff',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 20px rgba(220, 1, 0, 0.35)',
        }}
      >
        <ArrowUp size={20} />
      </button>
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isHome = pathname === '/';
  const transparentMode = isHome && !scrolled && !menuOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const navLinkStyle = ({ isActive }) => ({
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: 15,
    color: transparentMode
      ? isActive
        ? '#ffffff'
        : 'rgba(255, 255, 255, 0.85)'
      : isActive
      ? '#dc0100'
      : '#121d35',
    padding: '8px 16px',
    borderRadius: 9999,
    background: transparentMode
      ? isActive
        ? 'rgba(255, 255, 255, 0.14)'
        : 'transparent'
      : isActive
      ? '#fff4f4'
      : 'transparent',
    transition: 'all 0.2s ease',
  });

  const mobileLinkStyle = ({ isActive }) => ({
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: 16,
    color: isActive ? '#dc0100' : '#121d35',
    padding: '11px 14px',
    borderRadius: 12,
    background: isActive ? '#fff4f4' : 'transparent',
  });

  return (
    <header
      style={{
        position: isHome ? 'fixed' : 'sticky',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: transparentMode ? 'transparent' : 'rgba(255, 255, 255, 0.98)',
        backdropFilter: transparentMode ? 'none' : 'blur(12px)',
        borderBottom: transparentMode ? '1px solid transparent' : '1px solid var(--color-border)',
        transition: 'background 0.25s ease, border-color 0.25s ease',
      }}
    >
      <div
        className="container"
        style={{
          height: 76,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <Link to="/">
          <BrandLogo light={transparentMode} />
        </Link>

        <nav className="desktop-nav">
          <NavLink to="/" end style={navLinkStyle}>
            Home
          </NavLink>
          <NavLink to="/departments" style={navLinkStyle}>
            Departments
          </NavLink>
          <NavLink to="/doctors" style={navLinkStyle}>
            Doctors
          </NavLink>
          <NavLink to="/contact" style={navLinkStyle}>
            Contact
          </NavLink>
        </nav>

        <div className="desktop-cta">
          {user ? (
            <Link to="/portal" className="btn btn-accent btn-sm">
              <ShieldCheck size={16} />
              Staff Portal
            </Link>
          ) : (
            <Link to="/login" className="btn btn-accent btn-sm">
              Staff Login <ArrowRight size={15} />
            </Link>
          )}
        </div>

        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          style={{ color: transparentMode ? '#ffffff' : '#121d35' }}
        >
          {menuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {menuOpen && (
        <div className="mobile-nav-drawer">
          <NavLink to="/" end style={mobileLinkStyle}>
            Home
          </NavLink>
          <NavLink to="/departments" style={mobileLinkStyle}>
            Departments
          </NavLink>
          <NavLink to="/doctors" style={mobileLinkStyle}>
            Doctors
          </NavLink>
          <NavLink to="/contact" style={mobileLinkStyle}>
            Contact
          </NavLink>
          <div style={{ paddingTop: 8 }}>
            {user ? (
              <Link to="/portal" className="btn btn-accent" style={{ width: '100%' }}>
                <ShieldCheck size={16} /> Staff Portal
              </Link>
            ) : (
              <Link to="/login" className="btn btn-accent" style={{ width: '100%' }}>
                Staff Login <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === '/';
  const transparentMode = isHome && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  return (
    <header
      style={{
        position: isHome ? 'fixed' : 'sticky',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: transparentMode ? 'transparent' : 'rgba(255, 255, 255, 0.96)',
        backdropFilter: transparentMode ? 'none' : 'blur(12px)',
        borderBottom: transparentMode ? '1px solid transparent' : '1px solid var(--color-border)',
        transition: 'background 0.25s ease, border-color 0.25s ease',
      }}
    >
      <div
        className="container"
        style={{
          minHeight: 84,
          paddingTop: 10,
          paddingBottom: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <Link to="/">
          <BrandLogo light={transparentMode} />
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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

        <div>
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
      </div>
    </header>
  );
}

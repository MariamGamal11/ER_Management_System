import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Activity,
  Stethoscope,
  BedDouble,
  CreditCard,
  MessageSquare,
  BarChart3,
  Shield,
  LogOut,
  Globe,
  Menu,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

const ALL_NAV_ITEMS = [
  {
    to: '/portal',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    roles: ['Admin', 'Doctor', 'Nurse', 'Receptionist'],
  },
  {
    to: '/portal/visits',
    label: 'Patients & ER Visits',
    icon: Users,
    roles: ['Admin', 'Doctor', 'Nurse', 'Receptionist'],
  },
  {
    to: '/portal/clinical',
    label: 'Vitals & Triage',
    icon: Activity,
    roles: ['Admin', 'Doctor', 'Nurse'],
  },
  {
    to: '/portal/treatments',
    label: 'Treatments & Rx',
    icon: Stethoscope,
    roles: ['Admin', 'Doctor'],
  },
  {
    to: '/portal/beds',
    label: 'Beds & Rooms',
    icon: BedDouble,
    roles: ['Admin', 'Receptionist'],
  },
  {
    to: '/portal/payments',
    label: 'Payments & Refunds',
    icon: CreditCard,
    roles: ['Admin', 'Receptionist'],
  },
  {
    to: '/portal/tickets',
    label: 'Support Tickets',
    icon: MessageSquare,
    roles: ['Admin', 'Receptionist'],
  },
  {
    to: '/portal/reports',
    label: 'SQL Reports',
    icon: BarChart3,
    roles: ['Admin', 'Doctor', 'Nurse', 'Receptionist'],
  },
  {
    to: '/portal/admin',
    label: 'Admin Management',
    icon: Shield,
    roles: ['Admin'],
  },
];

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="portal-shell">
      {/* Mobile Top Bar (visible <= 900px) */}
      <div className="portal-mobile-bar">
        <Link to="/">
          <BrandLogo light />
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              padding: '3px 10px',
              borderRadius: 9999,
              background: '#dc0100',
              fontSize: 11.5,
              fontWeight: 700,
            }}
          >
            {user?.role}
          </span>
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle portal menu"
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: 'none',
              color: '#ffffff',
              borderRadius: 10,
              padding: 7,
              display: 'inline-flex',
              cursor: 'pointer',
            }}
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {sidebarOpen && <div className="portal-backdrop" onClick={() => setSidebarOpen(false)} />}

      <aside className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ padding: '0 8px 22px', borderBottom: '1px solid rgba(255,255,255,0.14)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link to="/">
              <BrandLogo light />
            </Link>
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              style={{ color: '#cbd5e1' }}
            >
              <X size={20} />
            </button>
          </div>
          <div style={{ marginTop: 14, fontSize: 13, color: '#cbd5e1' }}>
            <div style={{ fontWeight: 700, color: '#ffffff', fontSize: 14.5 }}>{user?.name}</div>
            <div>{user?.job_title}</div>
            <span
              style={{
                display: 'inline-block',
                marginTop: 8,
                padding: '3px 10px',
                borderRadius: 9999,
                background: '#dc0100',
                color: '#ffffff',
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              {user?.role}
            </span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 18, flex: 1 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '11px 14px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  color: isActive ? '#ffffff' : '#cbd5e1',
                  background: isActive ? '#dc0100' : 'transparent',
                  transition: 'all 0.15s ease',
                })}
              >
                <Icon size={17} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div
          style={{
            paddingTop: 16,
            borderTop: '1px solid rgba(255,255,255,0.14)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 14px',
              borderRadius: 10,
              color: '#cbd5e1',
              fontSize: 13.5,
            }}
          >
            <Globe size={16} /> Public Website
          </Link>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#ffffff',
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <main key={location.pathname} className="page-enter portal-main">
        <Outlet />
      </main>
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, MapPin, Clock } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer style={{ background: '#09227d', color: '#e2e8f0', padding: '64px 0 32px' }}>
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 36,
            paddingBottom: 40,
            borderBottom: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          <div>
            <BrandLogo light />
            <p style={{ marginTop: 14, color: '#cbd5e1', fontSize: 14.5, maxWidth: 300 }}>
              24/7 Emergency Medical Clinic &amp; Hospital Emergency Management System. Immediate
              triage, trauma care, and diagnostics — no appointment required.
            </p>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', fontSize: 16, marginBottom: 14 }}>Navigation</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14.5 }}>
              <Link to="/">Home</Link>
              <Link to="/departments">Departments &amp; Beds</Link>
              <Link to="/doctors">Doctors Directory</Link>
              <Link to="/contact">Contact &amp; Support Tickets</Link>
              <Link to="/login">Staff Portal Login</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', fontSize: 16, marginBottom: 14 }}>Emergency Desk</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14.5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Phone size={15} color="#ff6b6b" /> 24/7 Hotline: (555) 234-8765
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={15} color="#ff6b6b" /> Building A — Ground Floor &amp; Trauma Wing
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Clock size={15} color="#ff6b6b" /> Open 24 Hours / 7 Days a Week
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            paddingTop: 22,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: 13.5,
            color: '#94a3b8',
          }}
        >
          <span>© 2026 UrgentCare Emergency Management System. Synthetic educational dataset.</span>
          <span>Powered by React + Node.js + MySQL</span>
        </div>
      </div>
    </footer>
  );
}

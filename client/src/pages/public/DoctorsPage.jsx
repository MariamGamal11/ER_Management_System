import React, { useEffect, useState } from 'react';
import { Search, Stethoscope, Award, MapPin } from 'lucide-react';
import Reveal from '../../components/Reveal';
import { apiRequest } from '../../api/client';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/public/departments').then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (deptFilter) params.set('dept_id', deptFilter);
    const qs = params.toString() ? `?${params.toString()}` : '';
    apiRequest(`/public/doctors${qs}`)
      .then(setDoctors)
      .catch((e) => setError(e.message));
  }, [search, deptFilter]);

  return (
    <div>
      <section style={{ background: 'var(--color-alternate)', padding: '56px 0 44px', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <span className="badge badge-navy" style={{ marginBottom: 12 }}>
            Medical Team
          </span>
          <h1 style={{ fontSize: 'clamp(32px, 3.6vw, 48px)', marginBottom: 12 }}>
            Board-Certified Emergency Physicians
          </h1>
          <p style={{ maxWidth: 640, fontSize: 17, color: '#364159', margin: 0 }}>
            Search our emergency medicine, cardiology, and trauma surgery specialists by name,
            specialty, or clinical department.
          </p>
        </div>
      </section>

      <section style={{ padding: '48px 0 84px' }}>
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}

          <div
            className="card"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 14,
              alignItems: 'center',
              marginBottom: 32,
              padding: 18,
            }}
          >
            <div style={{ flex: '1 1 260px', position: 'relative' }}>
              <Search
                size={17}
                color="#6c757d"
                style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                placeholder="Search doctor name or specialty..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 40px',
                  borderRadius: 12,
                  border: '1.5px solid var(--color-border)',
                  fontSize: 14.5,
                }}
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{
                padding: '11px 16px',
                borderRadius: 12,
                border: '1.5px solid var(--color-border)',
                fontSize: 14.5,
                minWidth: 220,
              }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <Reveal>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: 24,
              }}
            >
            {doctors.map((doc) => (
              <div key={doc.person_id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #09227d, #1e40af)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-heading)',
                      fontWeight: 800,
                      fontSize: 20,
                      flexShrink: 0,
                    }}
                  >
                    {doc.name
                      .replace(/^Dr\.\s*/i, '')
                      .split(' ')
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 19, marginBottom: 2 }}>{doc.name}</h3>
                    <div style={{ fontSize: 13.5, color: '#dc0100', fontWeight: 600 }}>
                      {doc.specialty}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span className="badge badge-navy">{doc.department_name}</span>
                  <span className="badge badge-gray">{doc.doctor_id}</span>
                  {doc.is_manager && <span className="badge badge-red">Dept. Manager</span>}
                </div>

                <div style={{ fontSize: 14, color: '#364159', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Award size={15} color="#09227d" /> Degree: <strong>{doc.degree || 'MD'}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Stethoscope size={15} color="#09227d" /> Specialty: {doc.specialty}
                  </div>
                  {doc.locations.map((loc) => (
                    <div key={loc} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6c757d', fontSize: 13.5 }}>
                      <MapPin size={14} color="#dc0100" /> {loc}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            </div>
          </Reveal>

          {doctors.length === 0 && (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: '#6c757d' }}>
              No physicians found matching your search criteria.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { MapPin, BedDouble, UserCheck, Filter } from 'lucide-react';
import Reveal from '../../components/Reveal';
import { apiRequest } from '../../api/client';

const ROOM_TYPES = [
  'Trauma Bay',
  'Observation',
  'ICU',
  'Cardiac ICU',
  'Operating Room',
  'Recovery',
  'Isolation',
];

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/public/departments')
      .then(setDepartments)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (typeFilter) params.set('type', typeFilter);
    if (statusFilter) params.set('status', statusFilter);
    const qs = params.toString() ? `?${params.toString()}` : '';
    apiRequest(`/public/rooms${qs}`)
      .then(setRooms)
      .catch((e) => setError(e.message));
  }, [typeFilter, statusFilter]);

  return (
    <div>
      {/* Page Header */}
      <section style={{ background: 'var(--color-alternate)', padding: '56px 0 44px', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <span className="badge badge-red" style={{ marginBottom: 12 }}>
            Clinical Facilities
          </span>
          <h1 style={{ fontSize: 'clamp(32px, 3.6vw, 48px)', marginBottom: 12 }}>
            Departments, Rooms &amp; Bed Availability
          </h1>
          <p style={{ maxWidth: 640, fontSize: 17, color: '#364159', margin: 0 }}>
            Explore our emergency and specialty departments, department locations, and real-time room
            and bed readiness across the hospital.
          </p>
        </div>
      </section>

      <section style={{ padding: '56px 0 80px' }}>
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}

          {/* Departments Grid */}
          <h2 style={{ fontSize: 28, marginBottom: 22 }}>Hospital Departments</h2>
          <Reveal>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: 22,
                marginBottom: 56,
              }}
            >
            {departments.map((dept) => (
              <div key={dept.dept_id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-navy">{dept.code}</span>
                  <span className="badge badge-green">
                    <BedDouble size={13} /> {dept.available_beds} / {dept.total_beds} Beds Free
                  </span>
                </div>
                <h3 style={{ fontSize: 22 }}>{dept.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, color: '#364159' }}>
                  <UserCheck size={16} color="#09227d" />
                  <span>
                    <strong>Manager:</strong> {dept.manager_name || 'Unassigned'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {dept.locations.map((loc) => (
                    <div
                      key={loc}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: '#6c757d' }}
                    >
                      <MapPin size={14} color="#dc0100" /> {loc}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            </div>
          </Reveal>

          {/* Room & Bed Filterable Table */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 20,
            }}
          >
            <h2 style={{ fontSize: 28 }}>Live Rooms &amp; Bed Status</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Filter size={16} color="#6c757d" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{ padding: '9px 14px', borderRadius: 12, border: '1.5px solid var(--color-border)' }}
              >
                <option value="">All Room Types</option>
                {ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: '9px 14px', borderRadius: 12, border: '1.5px solid var(--color-border)' }}
              >
                <option value="">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div className="card data-table-wrap" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room No</th>
                  <th>Department</th>
                  <th>Room Type</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Beds Available</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.room_id}>
                    <td><strong>{r.room_no}</strong></td>
                    <td>{r.department_name}</td>
                    <td><span className="badge badge-navy">{r.type}</span></td>
                    <td>{r.location || '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.status === 'Available'
                            ? 'badge-green'
                            : r.status === 'Occupied'
                            ? 'badge-red'
                            : 'badge-amber'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>{r.available_beds} / {r.total_beds}</td>
                  </tr>
                ))}
                {rooms.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#6c757d', padding: 28 }}>
                      No rooms match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

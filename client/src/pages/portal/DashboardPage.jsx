import React, { useEffect, useState } from 'react';
import { Activity, BedDouble, MessageSquare, CreditCard } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [visits, setVisits] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    Promise.all([
      apiRequest('/public/summary'),
      apiRequest('/visits?status=Active'),
      apiRequest('/tickets'),
      apiRequest('/payments'),
    ])
      .then(([s, v, t, p]) => {
        setSummary(s);
        setVisits(v);
        setTickets(t);
        setPayments(p);
      })
      .catch(() => {});
  }, []);

  const openTickets = tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length;
  const totalNet = payments.reduce(
    (acc, p) => acc + Number(p.amount || 0) - Number(p.refund_amount || 0),
    0
  );

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 30, marginBottom: 4 }}>Welcome back, {user?.name}</h1>
        <p style={{ margin: 0, color: '#6c757d' }}>
          Role: <strong>{user?.role}</strong> • Live Emergency Department Overview
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 18,
          marginBottom: 28,
        }}
      >
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ padding: 12, borderRadius: 12, background: '#ffe5e5', color: '#dc0100' }}>
            <Activity size={22} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#121d35' }}>{visits.length}</div>
            <div style={{ fontSize: 13, color: '#6c757d' }}>Active ER Visits</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ padding: 12, borderRadius: 12, background: '#e6f7ee', color: '#0f7a43' }}>
            <BedDouble size={22} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#121d35' }}>
              {summary ? `${summary.available_beds}/${summary.total_beds}` : '—'}
            </div>
            <div style={{ fontSize: 13, color: '#6c757d' }}>Available Beds</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ padding: 12, borderRadius: 12, background: '#e9eeff', color: '#09227d' }}>
            <MessageSquare size={22} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#121d35' }}>{openTickets}</div>
            <div style={{ fontSize: 13, color: '#6c757d' }}>Open Support Tickets</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ padding: 12, borderRadius: 12, background: '#fff4db', color: '#a15c00' }}>
            <CreditCard size={22} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#121d35' }}>
              ${totalNet.toFixed(0)}
            </div>
            <div style={{ fontSize: 13, color: '#6c757d' }}>Net Payments Collected</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 20, marginBottom: 16 }}>Currently Active ER Visits</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit #</th>
                <th>Patient</th>
                <th>Arrival Mode</th>
                <th>Chief Complaint</th>
                <th>Triage Level</th>
                <th>Arrived</th>
              </tr>
            </thead>
            <tbody>
              {visits.map((v) => (
                <tr key={v.visit_id}>
                  <td><strong>#{v.visit_id}</strong></td>
                  <td>
                    {v.patient_name}{' '}
                    <span className="badge badge-gray">{v.patient_no}</span>
                    {v.is_unidentified && (
                      <span className="badge badge-red" style={{ marginLeft: 6 }}>
                        Unidentified
                      </span>
                    )}
                  </td>
                  <td>{v.arrival_mode}</td>
                  <td>{v.chief_complaint || '—'}</td>
                  <td>
                    {v.latest_triage_level ? (
                      <span
                        className={`badge ${
                          v.latest_triage_level <= 2 ? 'badge-red' : 'badge-amber'
                        }`}
                      >
                        Level {v.latest_triage_level}
                      </span>
                    ) : (
                      <span className="badge badge-gray">Pending</span>
                    )}
                  </td>
                  <td>{new Date(v.arrival_time).toLocaleString()}</td>
                </tr>
              ))}
              {visits.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6c757d', padding: 24 }}>
                    No active ER visits right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

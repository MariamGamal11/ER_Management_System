import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiRequest('/reports')
      .then(setData)
      .catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="alert alert-error">{err}</div>;
  if (!data) return <div style={{ color: '#6c757d' }}>Loading live SQL reports...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 28, marginBottom: 6 }}>SQL Analytical Reports</h1>
        <p style={{ color: '#6c757d', margin: 0 }}>
          Six live SQL reports demonstrating multi-table joins, <code>LEFT JOIN</code>,{' '}
          <code>GROUP BY</code>, aggregates, and correlated <code>NOT EXISTS</code> subqueries.
        </p>
      </div>

      {/* Report 1 */}
      <div className="card">
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>1. Active ER Visits, Triage &amp; Bed Status</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit #</th>
                <th>Patient</th>
                <th>Mode</th>
                <th>Triage Level</th>
                <th>Room / Bed</th>
                <th>Chief Complaint</th>
              </tr>
            </thead>
            <tbody>
              {data.activeVisits.map((r) => (
                <tr key={r.visit_id}>
                  <td><strong>#{r.visit_id}</strong></td>
                  <td>{r.patient_name} ({r.patient_no})</td>
                  <td>{r.arrival_mode}</td>
                  <td>
                    {r.triage_level ? (
                      <span
                        className={`badge ${
                          r.triage_level <= 2
                            ? 'badge-red'
                            : r.triage_level === 3
                            ? 'badge-amber'
                            : 'badge-green'
                        }`}
                      >
                        Level {r.triage_level}
                      </span>
                    ) : (
                      <span className="badge badge-gray">Pending</span>
                    )}
                  </td>
                  <td>{r.room_no ? `${r.room_no} / ${r.bed_no}` : 'Unassigned'}</td>
                  <td>{r.chief_complaint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report 2 */}
      <div className="card">
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>2. Department Activity &amp; Physician Salary Summary</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Department</th>
                <th>Manager</th>
                <th>Doctors</th>
                <th>Avg Doctor Salary</th>
                <th>Rooms</th>
              </tr>
            </thead>
            <tbody>
              {data.departmentActivity.map((r) => (
                <tr key={r.code}>
                  <td><span className="badge badge-navy">{r.code}</span></td>
                  <td><strong>{r.department_name}</strong></td>
                  <td>{r.manager_name || '—'}</td>
                  <td>{r.doctor_count}</td>
                  <td>${Number(r.avg_doctor_salary || 0).toLocaleString()}</td>
                  <td>{r.room_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report 3 & 4 side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 22 }}>
        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>3. Bed Utilization by Room Type</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room Type</th>
                  <th>Total</th>
                  <th>Available</th>
                  <th>Occupied</th>
                  <th>Maint.</th>
                </tr>
              </thead>
              <tbody>
                {data.bedUtilization.map((r) => (
                  <tr key={r.room_type}>
                    <td><strong>{r.room_type}</strong></td>
                    <td>{r.total_beds}</td>
                    <td><span className="badge badge-green">{r.available_beds}</span></td>
                    <td><span className="badge badge-red">{r.occupied_beds}</span></td>
                    <td><span className="badge badge-amber">{r.maintenance_beds}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>4. Unpaid ER Visits (NOT EXISTS Subquery)</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Visit #</th>
                  <th>Patient</th>
                  <th>Status</th>
                  <th>Chief Complaint</th>
                </tr>
              </thead>
              <tbody>
                {data.unpaidVisits.map((r) => (
                  <tr key={r.visit_id}>
                    <td><strong>#{r.visit_id}</strong></td>
                    <td>{r.patient_name}</td>
                    <td><span className="badge badge-amber">{r.status}</span></td>
                    <td>{r.chief_complaint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Report 5 & 6 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 22 }}>
        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>5. Payment &amp; Refund Revenue Breakdown</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Count</th>
                  <th>Billed</th>
                  <th>Refunded</th>
                  <th>Net</th>
                </tr>
              </thead>
              <tbody>
                {data.paymentSummary.map((r, i) => (
                  <tr key={i}>
                    <td><strong>{r.method}</strong></td>
                    <td>{r.status}</td>
                    <td>{r.transaction_count}</td>
                    <td>${Number(r.total_billed).toFixed(2)}</td>
                    <td>${Number(r.total_refunded).toFixed(2)}</td>
                    <td><strong>${Number(r.net_collected).toFixed(2)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>6. Prescription &amp; Medication Usage</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Medication</th>
                  <th>Form</th>
                  <th>Times Prescribed</th>
                  <th>Doctors</th>
                </tr>
              </thead>
              <tbody>
                {data.medicationUsage.map((r, i) => (
                  <tr key={i}>
                    <td><strong>{r.medication_name}</strong></td>
                    <td>{r.form}</td>
                    <td>{r.times_prescribed}</td>
                    <td>{r.prescribing_doctors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

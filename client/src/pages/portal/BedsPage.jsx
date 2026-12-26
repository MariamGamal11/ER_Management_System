import React, { useEffect, useState } from 'react';
import { BedDouble, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function BedsPage() {
  const { user } = useAuth();
  const [beds, setBeds] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [visits, setVisits] = useState([]);
  const [visitId, setVisitId] = useState('');
  const [bedId, setBedId] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadAll() {
    try {
      const [bData, vData] = await Promise.all([apiRequest('/beds'), apiRequest('/visits')]);
      setBeds(bData.beds);
      setAssignments(bData.assignments);
      setVisits(vData);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAssign(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest('/beds/assign', {
        method: 'POST',
        body: { visit_id: visitId, bed_id: bedId },
      });
      setMsg(`Bed assignment #${res.assignment_id} recorded.`);
      setVisitId('');
      setBedId('');
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleRelease(id) {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/beds/assignments/${id}/release`, { method: 'PATCH' });
      setMsg(`Bed assignment #${id} closed and bed marked Available.`);
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Beds &amp; Room Allocation</h1>
      <p style={{ color: '#6c757d', margin: '0 0 24px' }}>
        Only <strong>Receptionists</strong> can record bed assignments and transfers. Overlapping
        assignments for the same bed or the same visit are blocked.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {user?.role === 'Receptionist' && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 19, marginBottom: 14 }}>Assign Bed to ER Visit</h2>
          <form onSubmit={handleAssign} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
            <div className="field" style={{ flex: 1, minWidth: 220 }}>
              <label>Active ER Visit *</label>
              <select required value={visitId} onChange={(e) => setVisitId(e.target.value)}>
                <option value="">-- Select Active Visit --</option>
                {visits
                  .filter((v) => v.status === 'Active')
                  .map((v) => (
                    <option key={v.visit_id} value={v.visit_id}>
                      Visit #{v.visit_id} — {v.patient_name} ({v.status})
                    </option>
                  ))}
              </select>
            </div>
            <div className="field" style={{ flex: 1, minWidth: 220 }}>
              <label>Bed *</label>
              <select required value={bedId} onChange={(e) => setBedId(e.target.value)}>
                <option value="">-- Select Bed --</option>
                {beds.map((b) => (
                  <option key={b.bed_id} value={b.bed_id}>
                    {b.room_no} / {b.bed_no} ({b.room_type}) —{' '}
                    {b.room_status === 'Maintenance' ? 'Room Maintenance' : b.service_status}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-accent btn-sm">
              <BedDouble size={15} /> Assign Bed
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Bed Assignment History</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Visit # / Patient</th>
                <th>Room / Bed</th>
                <th>Assigned By</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.assignment_id}>
                  <td><strong>#{a.assignment_id}</strong></td>
                  <td>Visit #{a.visit_id} — {a.patient_name}</td>
                  <td>
                    <strong>{a.room_no}</strong> / {a.bed_no}{' '}
                    <span className="badge badge-navy">{a.room_type}</span>
                  </td>
                  <td>{a.assigned_by_name}</td>
                  <td>{new Date(a.start_time).toLocaleString()}</td>
                  <td>
                    {a.end_time ? (
                      new Date(a.end_time).toLocaleString()
                    ) : (
                      <span className="badge badge-red">Active</span>
                    )}
                  </td>
                  <td>
                    {!a.end_time && user?.role === 'Receptionist' && (
                      <button
                        className="btn btn-outline-dark btn-sm"
                        onClick={() => handleRelease(a.assignment_id)}
                      >
                        <CheckCircle2 size={14} /> Release
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

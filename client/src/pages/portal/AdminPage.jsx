import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [deptId, setDeptId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadAll() {
    try {
      const res = await apiRequest('/admin/overview');
      setData(res);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAssignManager(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/admin/departments/${deptId}/manager`, {
        method: 'PATCH',
        body: { manager_person_id: managerId },
      });
      setMsg('Department manager updated successfully.');
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  if (!data) return <div style={{ color: '#6c757d' }}>{err || 'Loading admin panel...'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 28, marginBottom: 6 }}>Admin Management</h1>
        <p style={{ color: '#6c757d', margin: 0 }}>
          Manage department managers (must be a doctor working in that same department) and inspect
          all staff accounts.
        </p>
      </div>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Assign Department Manager</h2>
        <form onSubmit={handleAssignManager} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
          <div className="field" style={{ flex: 1, minWidth: 200 }}>
            <label>Department *</label>
            <select required value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              <option value="">-- Select Department --</option>
              {data.departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>
                  {d.name} ({d.code}) — Current: {d.manager_name || 'None'}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ flex: 1, minWidth: 220 }}>
            <label>Doctor (must belong to selected department) *</label>
            <select required value={managerId} onChange={(e) => setManagerId(e.target.value)}>
              <option value="">-- Select Doctor --</option>
              {data.doctors.map((doc) => (
                <option key={doc.person_id} value={doc.person_id}>
                  {doc.name} ({doc.department_name})
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            <Shield size={15} /> Update Manager
          </button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Hospital Staff Directory &amp; Logins</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Role</th>
                <th>Job Title</th>
                <th>Username</th>
                <th>Salary</th>
              </tr>
            </thead>
            <tbody>
              {data.staff.map((s) => (
                <tr key={s.person_id}>
                  <td><strong>{s.employee_id}</strong></td>
                  <td>{s.name}</td>
                  <td><span className="badge badge-navy">{s.role}</span></td>
                  <td>{s.job_title}</td>
                  <td><code>{s.username || '—'}</code></td>
                  <td>${Number(s.salary).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

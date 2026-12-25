import React, { useEffect, useState } from 'react';
import { Shield, UserPlus, X, Trash2, Pencil } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const EMPTY_STAFF = {
  role: 'Doctor',
  name: '',
  ssn: '',
  sex: 'M',
  birth_date: '',
  employee_id: '',
  job_title: '',
  salary: '',
  username: '',
  password: '',
  doctor_id: '',
  specialty: '',
  degree: 'MD',
  dept_id: '',
};

export default function AdminPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [deptId, setDeptId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF);
  const [modalErr, setModalErr] = useState('');
  const [saving, setSaving] = useState(false);

  const [editStaff, setEditStaff] = useState(null);
  const [editForm, setEditForm] = useState({ job_title: '', salary: '' });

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

  async function handleAddStaff(e) {
    e.preventDefault();
    setModalErr('');
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      const res = await apiRequest('/admin/staff', {
        method: 'POST',
        body: staffForm,
      });
      setMsg(`${res.role} "${res.name}" added (username: ${res.username}).`);
      setStaffForm(EMPTY_STAFF);
      setModalOpen(false);
      loadAll();
    } catch (e2) {
      setModalErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStaff(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/admin/staff/${editStaff.person_id}`, {
        method: 'PATCH',
        body: editForm,
      });
      setMsg(`Updated "${editStaff.name}" successfully.`);
      setEditStaff(null);
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleDeleteStaff(staff) {
    if (!window.confirm(`Delete staff member "${staff.name}" (${staff.role})?`)) return;
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/admin/staff/${staff.person_id}`, { method: 'DELETE' });
      setMsg(`Staff member "${staff.name}" deleted.`);
      loadAll();
    } catch (e) {
      setErr(e.message);
    }
  }

  if (!data) return <div style={{ color: '#6c757d' }}>{err || 'Loading admin panel...'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <h1 style={{ fontSize: 28, marginBottom: 6 }}>Admin Management</h1>
          <p style={{ color: '#6c757d', margin: 0 }}>
            Add doctors, nurses, receptionists, or admins and manage department managers.
          </p>
        </div>

        <button
          className="btn btn-accent btn-sm"
          onClick={() => {
            setModalErr('');
            setModalOpen(true);
          }}
        >
          <UserPlus size={16} /> Add Staff Member
        </button>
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
                <th>Action</th>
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
                  <td>{s.salary != null ? `$${Number(s.salary).toLocaleString()}` : '—'}</td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={() => {
                        setEditStaff(s);
                        setEditForm({
                          job_title: s.job_title || '',
                          salary: s.salary != null ? String(s.salary) : '',
                        });
                      }}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    {s.person_id !== user?.person_id ? (
                      <button
                        type="button"
                        className="btn btn-outline-dark btn-sm"
                        style={{ color: '#dc0100', borderColor: '#ffe5e5' }}
                        onClick={() => handleDeleteStaff(s)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    ) : (
                      <span className="badge badge-gray">Current</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Staff Modal */}
      {editStaff && (
        <div
          onClick={() => setEditStaff(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(12, 23, 56, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="card page-enter"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 460, borderRadius: 22, padding: '24px 26px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: 20, color: '#09227d' }}>Edit {editStaff.name}</h2>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6c757d' }}>
                  {editStaff.employee_id} • {editStaff.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditStaff(null)}
                style={{ background: '#f5f7ff', border: 'none', borderRadius: 10, padding: 7, cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateStaff} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>Job Title *</label>
                <input
                  required
                  value={editForm.job_title}
                  onChange={(e) => setEditForm({ ...editForm, job_title: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Salary ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editForm.salary}
                  onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setEditStaff(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Member Popup Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(12, 23, 56, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="card page-enter"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 620,
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: 22,
              padding: '26px 28px',
              position: 'relative',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18,
              }}
            >
              <div>
                <h2 style={{ fontSize: 22, color: '#09227d' }}>Add New Staff Member</h2>
                <p style={{ margin: '2px 0 0', fontSize: 13.5, color: '#6c757d' }}>
                  Creates PERSON, EMPLOYEE, role subtype, and USER_ACCOUNT in one transaction.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                style={{
                  background: '#f5f7ff',
                  border: 'none',
                  borderRadius: 10,
                  padding: 7,
                  cursor: 'pointer',
                  color: '#121d35',
                  display: 'inline-flex',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {modalErr && <div className="alert alert-error">{modalErr}</div>}

            <form onSubmit={handleAddStaff} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label>Staff Role *</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                  >
                    <option value="Doctor">Doctor</option>
                    <option value="Nurse">Nurse</option>
                    <option value="Receptionist">Receptionist</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <div className="field">
                  <label>Full Name *</label>
                  <input
                    required
                    placeholder="e.g. Dr. Nour Adel"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label>SSN</label>
                  <input
                    placeholder="14-digit ID"
                    value={staffForm.ssn}
                    onChange={(e) => setStaffForm({ ...staffForm, ssn: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Sex</label>
                  <select
                    value={staffForm.sex}
                    onChange={(e) => setStaffForm({ ...staffForm, sex: e.target.value })}
                  >
                    <option value="M">M</option>
                    <option value="F">F</option>
                  </select>
                </div>
                <div className="field">
                  <label>Birth Date</label>
                  <input
                    type="date"
                    value={staffForm.birth_date}
                    onChange={(e) => setStaffForm({ ...staffForm, birth_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label>Employee ID *</label>
                  <input
                    required
                    placeholder="EMP-1009"
                    value={staffForm.employee_id}
                    onChange={(e) => setStaffForm({ ...staffForm, employee_id: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Job Title *</label>
                  <input
                    required
                    placeholder="e.g. ER Nurse"
                    value={staffForm.job_title}
                    onChange={(e) => setStaffForm({ ...staffForm, job_title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Salary ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="12000"
                    value={staffForm.salary}
                    onChange={(e) => setStaffForm({ ...staffForm, salary: e.target.value })}
                  />
                </div>
              </div>

              {staffForm.role === 'Doctor' && (
                <div
                  style={{
                    background: '#f5f7ff',
                    border: '1px solid var(--color-border)',
                    borderRadius: 14,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#09227d' }}>
                    Doctor Details
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Doctor ID *</label>
                      <input
                        required
                        placeholder="DOC-104"
                        value={staffForm.doctor_id}
                        onChange={(e) => setStaffForm({ ...staffForm, doctor_id: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Department *</label>
                      <select
                        required
                        value={staffForm.dept_id}
                        onChange={(e) => setStaffForm({ ...staffForm, dept_id: e.target.value })}
                      >
                        <option value="">-- Select Department --</option>
                        {data.departments.map((d) => (
                          <option key={d.dept_id} value={d.dept_id}>
                            {d.name} ({d.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Specialty *</label>
                      <input
                        required
                        placeholder="e.g. Emergency Medicine"
                        value={staffForm.specialty}
                        onChange={(e) => setStaffForm({ ...staffForm, specialty: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Degree</label>
                      <input
                        placeholder="MD"
                        value={staffForm.degree}
                        onChange={(e) => setStaffForm({ ...staffForm, degree: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="form-grid-2">
                <div className="field">
                  <label>Login Username *</label>
                  <input
                    required
                    placeholder="e.g. dr.nour"
                    value={staffForm.username}
                    onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Login Password *</label>
                  <input
                    required
                    type="password"
                    placeholder="Set login password"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-accent btn-sm">
                  <UserPlus size={15} /> {saving ? 'Saving...' : `Add ${staffForm.role}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

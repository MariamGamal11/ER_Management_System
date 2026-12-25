import React, { useEffect, useState } from 'react';
import { HeartPulse, ClipboardList, Pencil } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ClinicalPage() {
  const { user } = useAuth();
  const [visits, setVisits] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [triage, setTriage] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [vForm, setVForm] = useState({
    visit_id: '',
    bp_sys: '120',
    bp_dia: '80',
    heart_rate: '78',
    temperature: '37.0',
    spo2: '98',
  });
  const [editingVitalsId, setEditingVitalsId] = useState(null);

  const [tForm, setTForm] = useState({
    visit_id: '',
    triage_level: '3',
    notes: '',
  });
  const [editingTriageId, setEditingTriageId] = useState(null);

  async function loadAll() {
    try {
      const [vs, vit, tri] = await Promise.all([
        apiRequest('/visits'),
        apiRequest('/clinical/vitals'),
        apiRequest('/clinical/triage'),
      ]);
      setVisits(vs);
      setVitals(vit);
      setTriage(tri);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleVitals(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      if (editingVitalsId) {
        await apiRequest(`/clinical/vitals/${editingVitalsId}`, {
          method: 'PATCH',
          body: vForm,
        });
        setMsg(`Vitals record #${editingVitalsId} updated.`);
        setEditingVitalsId(null);
      } else {
        const res = await apiRequest('/clinical/vitals', { method: 'POST', body: vForm });
        setMsg(`Vitals record #${res.vitals_id} saved.`);
      }
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  function startEditVitals(row) {
    setEditingVitalsId(row.vitals_id);
    setVForm({
      visit_id: String(row.visit_id),
      bp_sys: row.bp_sys != null ? String(row.bp_sys) : '',
      bp_dia: row.bp_dia != null ? String(row.bp_dia) : '',
      heart_rate: row.heart_rate != null ? String(row.heart_rate) : '',
      temperature: row.temperature != null ? String(row.temperature) : '',
      spo2: row.spo2 != null ? String(row.spo2) : '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleTriage(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      if (editingTriageId) {
        await apiRequest(`/clinical/triage/${editingTriageId}`, {
          method: 'PATCH',
          body: { triage_level: tForm.triage_level, notes: tForm.notes },
        });
        setMsg(`Triage assessment #${editingTriageId} updated.`);
        setEditingTriageId(null);
        setTForm({ visit_id: '', triage_level: '3', notes: '' });
      } else {
        const res = await apiRequest('/clinical/triage', { method: 'POST', body: tForm });
        setMsg(`Triage assessment #${res.triage_id} saved.`);
        setTForm({ ...tForm, notes: '' });
      }
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  function startEditTriage(row) {
    setEditingTriageId(row.triage_id);
    setTForm({
      visit_id: String(row.visit_id),
      triage_level: String(row.triage_level),
      notes: row.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Vitals &amp; Triage Assessments</h1>
      <p style={{ color: '#6c757d', margin: '0 0 24px' }}>
        Only <strong>Nurses</strong> can record vital signs (<code>VITALS_RECORD</code>). Triage
        assessments (<code>TRIAGE_ASSESSMENT</code>) are kept separate and can be recorded by any
        authorized staff employee.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="responsive-2col" style={{ marginBottom: 28 }}>
        {/* Vitals Form (Shown only to Nurses) */}
        {user?.role === 'Nurse' && (
          <div className="card" style={editingVitalsId ? { borderColor: '#dc0100', background: '#fff4f4' } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 19 }}>
                {editingVitalsId ? `Edit Vitals #${editingVitalsId}` : 'Record Vital Signs'}
              </h2>
              <span className="badge badge-red">{editingVitalsId ? 'Editing' : 'Nurse'}</span>
            </div>
            <form onSubmit={handleVitals} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>ER Visit *</label>
                <select
                  required
                  disabled={Boolean(editingVitalsId)}
                  value={vForm.visit_id}
                  onChange={(e) => setVForm({ ...vForm, visit_id: e.target.value })}
                >
                  <option value="">-- Select Visit --</option>
                  {visits.map((v) => (
                    <option key={v.visit_id} value={v.visit_id}>
                      Visit #{v.visit_id} — {v.patient_name} ({v.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-grid-2">
                <div className="field">
                  <label>BP Systolic</label>
                  <input
                    type="number"
                    value={vForm.bp_sys}
                    onChange={(e) => setVForm({ ...vForm, bp_sys: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>BP Diastolic</label>
                  <input
                    type="number"
                    value={vForm.bp_dia}
                    onChange={(e) => setVForm({ ...vForm, bp_dia: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid-3">
                <div className="field">
                  <label>HR (bpm)</label>
                  <input
                    type="number"
                    value={vForm.heart_rate}
                    onChange={(e) => setVForm({ ...vForm, heart_rate: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={vForm.temperature}
                    onChange={(e) => setVForm({ ...vForm, temperature: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>SpO2 (%)</label>
                  <input
                    type="number"
                    value={vForm.spo2}
                    onChange={(e) => setVForm({ ...vForm, spo2: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-accent btn-sm">
                  <HeartPulse size={15} /> {editingVitalsId ? 'Update Vitals' : 'Save Vitals'}
                </button>
                {editingVitalsId && (
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => setEditingVitalsId(null)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* Triage Form */}
        <div className="card" style={editingTriageId ? { borderColor: '#09227d', background: '#f5f7ff' } : undefined}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 19 }}>
              {editingTriageId ? `Edit Triage Assessment #${editingTriageId}` : 'Record Triage Assessment'}
            </h2>
            {editingTriageId && <span className="badge badge-navy">Editing</span>}
          </div>
          <form onSubmit={handleTriage} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>ER Visit *</label>
              <select
                required
                disabled={Boolean(editingTriageId)}
                value={tForm.visit_id}
                onChange={(e) => setTForm({ ...tForm, visit_id: e.target.value })}
              >
                <option value="">-- Select Visit --</option>
                {visits.map((v) => (
                  <option key={v.visit_id} value={v.visit_id}>
                    Visit #{v.visit_id} — {v.patient_name} ({v.status})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Triage Level (1 = Resuscitation .. 5 = Non-Urgent) *</label>
              <select
                value={tForm.triage_level}
                onChange={(e) => setTForm({ ...tForm, triage_level: e.target.value })}
              >
                <option value="1">1 — Resuscitation (Immediate)</option>
                <option value="2">2 — Emergent</option>
                <option value="3">3 — Urgent</option>
                <option value="4">4 — Less Urgent</option>
                <option value="5">5 — Non-Urgent</option>
              </select>
            </div>
            <div className="field">
              <label>Clinical Notes</label>
              <textarea
                rows={4}
                value={tForm.notes}
                onChange={(e) => setTForm({ ...tForm, notes: e.target.value })}
                placeholder="Acuity rationale & immediate orders..."
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary btn-sm">
                <ClipboardList size={15} /> {editingTriageId ? 'Update Triage' : 'Save Triage Assessment'}
              </button>
              {editingTriageId && (
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  onClick={() => {
                    setEditingTriageId(null);
                    setTForm({ visit_id: '', triage_level: '3', notes: '' });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Tables */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Recent Vitals Records</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit #</th>
                <th>Patient</th>
                <th>BP (mmHg)</th>
                <th>HR</th>
                <th>Temp</th>
                <th>SpO2</th>
                <th>Nurse</th>
                <th>Recorded At</th>
                {user?.role === 'Nurse' && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {vitals.map((v) => (
                <tr key={v.vitals_id}>
                  <td><strong>#{v.visit_id}</strong></td>
                  <td>{v.patient_name}</td>
                  <td>{v.bp_sys}/{v.bp_dia}</td>
                  <td>{v.heart_rate} bpm</td>
                  <td>{v.temperature} °C</td>
                  <td>{v.spo2}%</td>
                  <td>{v.nurse_name}</td>
                  <td>{new Date(v.recorded_at).toLocaleString()}</td>
                  {user?.role === 'Nurse' && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline-dark btn-sm"
                        onClick={() => startEditVitals(v)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Recent Triage Assessments</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit #</th>
                <th>Patient</th>
                <th>Level</th>
                <th>Assessed By</th>
                <th>Notes</th>
                <th>Assessed At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {triage.map((t) => (
                <tr key={t.triage_id}>
                  <td><strong>#{t.visit_id}</strong></td>
                  <td>{t.patient_name}</td>
                  <td>
                    <span className={`badge ${t.triage_level <= 2 ? 'badge-red' : 'badge-amber'}`}>
                      Level {t.triage_level}
                    </span>
                  </td>
                  <td>{t.assessor_name}</td>
                  <td>{t.notes || '—'}</td>
                  <td>{new Date(t.assessed_at).toLocaleString()}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={() => startEditTriage(t)}
                    >
                      <Pencil size={13} /> Edit
                    </button>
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

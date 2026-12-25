import React, { useEffect, useState } from 'react';
import { Stethoscope, Pill, Plus, Trash2, Pencil } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function TreatmentsPage() {
  const { user } = useAuth();
  const [visits, setVisits] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [medCatalog, setMedCatalog] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [treatVisitId, setTreatVisitId] = useState('');
  const [rxVisitId, setRxVisitId] = useState('');
  const [rxItems, setRxItems] = useState([{ med_id: '', instructions: '' }]);
  const [editingRxId, setEditingRxId] = useState(null);

  async function loadAll() {
    try {
      const [vs, tr, meds] = await Promise.all([
        apiRequest('/visits'),
        apiRequest('/treatments'),
        apiRequest('/treatments/medications'),
      ]);
      setVisits(vs);
      setTreatments(tr);
      setMedCatalog(meds);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddTreatment(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/treatments', { method: 'POST', body: { visit_id: treatVisitId } });
      setMsg(`Recorded your treatment relationship for Visit #${treatVisitId}.`);
      setTreatVisitId('');
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleCreatePrescription(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      if (editingRxId) {
        await apiRequest(`/treatments/prescriptions/${editingRxId}`, {
          method: 'PATCH',
          body: { medications: rxItems },
        });
        setMsg(`Prescription #${editingRxId} updated.`);
        setEditingRxId(null);
      } else {
        const res = await apiRequest('/treatments/prescriptions', {
          method: 'POST',
          body: { visit_id: rxVisitId, medications: rxItems },
        });
        setMsg(`Prescription #${res.prescription_id} issued for Visit #${rxVisitId}.`);
      }
      setRxVisitId('');
      setRxItems([{ med_id: '', instructions: '' }]);
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  function startEditRx(t) {
    setEditingRxId(t.prescription_id);
    setRxVisitId(String(t.visit_id));
    setRxItems(
      t.medications.length > 0
        ? t.medications.map((m) => ({ med_id: String(m.med_id), instructions: m.instructions }))
        : [{ med_id: '', instructions: '' }]
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Treatments &amp; Prescriptions</h1>
      <p style={{ color: '#6c757d', margin: '0 0 24px' }}>
        Doctors record treatment participation once per visit (even without medication) and can
        issue at most <strong>one prescription per visit</strong> with one or more medications.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {user?.role === 'Doctor' && (
        <div className="responsive-2col" style={{ marginBottom: 28 }}>
          <div className="card">
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>Record Treating Doctor</h2>
            <form onSubmit={handleAddTreatment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>ER Visit *</label>
                <select
                  required
                  value={treatVisitId}
                  onChange={(e) => setTreatVisitId(e.target.value)}
                >
                  <option value="">-- Select Visit --</option>
                  {visits.map((v) => (
                    <option key={v.visit_id} value={v.visit_id}>
                      Visit #{v.visit_id} — {v.patient_name} ({v.status})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Stethoscope size={15} /> Record Treatment
              </button>
            </form>
          </div>

          <div className="card" style={editingRxId ? { borderColor: '#dc0100', background: '#fff4f4' } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 19 }}>
                {editingRxId ? `Edit Prescription #${editingRxId}` : 'Issue Prescription'}
              </h2>
              {editingRxId && <span className="badge badge-red">Editing</span>}
            </div>
            <form onSubmit={handleCreatePrescription} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>ER Visit *</label>
                <select
                  required
                  disabled={Boolean(editingRxId)}
                  value={rxVisitId}
                  onChange={(e) => setRxVisitId(e.target.value)}
                >
                  <option value="">-- Select Visit --</option>
                  {visits.map((v) => (
                    <option key={v.visit_id} value={v.visit_id}>
                      Visit #{v.visit_id} — {v.patient_name}
                    </option>
                  ))}
                </select>
              </div>

              {rxItems.map((item, idx) => (
                <div key={idx} className="rx-item-row">
                  <select
                    required
                    value={item.med_id}
                    onChange={(e) => {
                      const next = [...rxItems];
                      next[idx].med_id = e.target.value;
                      setRxItems(next);
                    }}
                    style={{ padding: '9px 10px', borderRadius: 10, border: '1.5px solid var(--color-border)' }}
                  >
                    <option value="">Medication...</option>
                    {medCatalog.map((m) => (
                      <option key={m.med_id} value={m.med_id}>
                        {m.name} ({m.form})
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Dosage instructions..."
                    value={item.instructions}
                    onChange={(e) => {
                      const next = [...rxItems];
                      next[idx].instructions = e.target.value;
                      setRxItems(next);
                    }}
                    style={{ padding: '9px 10px', borderRadius: 10, border: '1.5px solid var(--color-border)' }}
                  />
                  {rxItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRxItems(rxItems.filter((_, i) => i !== idx))}
                      style={{ background: '#ffe5e5', color: '#dc0100', border: 'none', borderRadius: 10, padding: '0 10px', cursor: 'pointer' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  onClick={() => setRxItems([...rxItems, { med_id: '', instructions: '' }])}
                >
                  <Plus size={14} /> Add Medication
                </button>
                <button type="submit" className="btn btn-accent btn-sm">
                  <Pill size={15} /> {editingRxId ? 'Update Prescription' : 'Issue Prescription'}
                </button>
                {editingRxId && (
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => {
                      setEditingRxId(null);
                      setRxVisitId('');
                      setRxItems([{ med_id: '', instructions: '' }]);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Treatment &amp; Prescription History</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit #</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Prescription</th>
                <th>Medications &amp; Instructions</th>
                {user?.role === 'Doctor' && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {treatments.map((t) => (
                <tr key={`${t.visit_id}-${t.doctor_person_id}`}>
                  <td><strong>#{t.visit_id}</strong></td>
                  <td>{t.patient_name}</td>
                  <td>
                    {t.doctor_name}{' '}
                    <span className="badge badge-navy">{t.specialty}</span>
                  </td>
                  <td>
                    {t.prescription_id ? (
                      <span className="badge badge-green">Rx #{t.prescription_id}</span>
                    ) : (
                      <span className="badge badge-gray">No Rx</span>
                    )}
                  </td>
                  <td>
                    {t.medications.length > 0 ? (
                      <ul style={{ margin: 0, paddingLeft: 16 }}>
                        {t.medications.map((m) => (
                          <li key={m.med_id}>
                            <strong>{m.medication_name}</strong> ({m.form}): {m.instructions}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      '—'
                    )}
                  </td>
                  {user?.role === 'Doctor' && (
                    <td>
                      {t.prescription_id && t.doctor_person_id === user.person_id && (
                        <button
                          type="button"
                          className="btn btn-outline-dark btn-sm"
                          onClick={() => startEditRx(t)}
                        >
                          <Pencil size={13} /> Edit Rx
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

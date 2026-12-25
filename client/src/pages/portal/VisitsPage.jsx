import React, { useEffect, useState } from 'react';
import { UserPlus, Zap, Search, LogOut, UserCheck, X } from 'lucide-react';
import { apiRequest } from '../../api/client';

const COMPLAINT_CHIPS = [
  'Severe chest pain',
  'Shortness of breath',
  'Road traffic accident',
  'High fever & chills',
  'Fracture / Fall injury',
  'Severe bleeding',
  'Dizziness / Fainting',
];

const EMPTY_INTAKE = {
  patient_id: '',
  patient_no: '',
  name: '',
  ssn: '',
  sex: 'M',
  birth_date: '',
  phone: '',
  address: '',
  medical_history: '',
  arrival_mode: 'Ambulance',
  chief_complaint: '',
};

export default function VisitsPage() {
  const [patients, setPatients] = useState([]);
  const [visits, setVisits] = useState([]);
  const [mode, setMode] = useState('new'); // 'new' | 'unidentified' | 'returning'
  const [intake, setIntake] = useState(EMPTY_INTAKE);
  const [patientSearch, setPatientSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Depart state
  const [departVisitId, setDepartVisitId] = useState(null);
  const [depForm, setDepForm] = useState({ disposition: 'Discharged', destination: '' });

  // Identify unidentified patient modal state
  const [identifyTarget, setIdentifyTarget] = useState(null);
  const [idForm, setIdForm] = useState({
    name: '',
    ssn: '',
    sex: 'M',
    birth_date: '',
    phone: '',
    address: '',
    medical_history: '',
  });

  async function loadAll() {
    try {
      const [p, v] = await Promise.all([apiRequest('/visits/patients'), apiRequest('/visits')]);
      setPatients(p);
      setVisits(v);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredPatients = patients.filter((p) => {
    if (!patientSearch.trim()) return true;
    const q = patientSearch.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.patient_no && p.patient_no.toLowerCase().includes(q)) ||
      (p.ssn && p.ssn.toLowerCase().includes(q))
    );
  });

  function addComplaintChip(chip) {
    setIntake((prev) => {
      if (!prev.chief_complaint.trim()) return { ...prev, chief_complaint: chip };
      if (prev.chief_complaint.toLowerCase().includes(chip.toLowerCase())) return prev;
      return { ...prev, chief_complaint: `${prev.chief_complaint}, ${chip}` };
    });
  }

  async function handleQuickIntake(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/visits/quick-intake', {
        method: 'POST',
        body: { mode, ...intake },
      });
      setMsg(
        `ER Visit #${res.visit_id} started for patient ${res.patient_no} (person_id #${res.person_id}).`
      );
      setIntake(EMPTY_INTAKE);
      setPatientSearch('');
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDepart(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/visits/${departVisitId}/depart`, { method: 'PATCH', body: depForm });
      setMsg(`ER Visit #${departVisitId} marked completed (${depForm.disposition}).`);
      setDepartVisitId(null);
      setDepForm({ disposition: 'Discharged', destination: '' });
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleIdentifySubmit(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/visits/patients/${identifyTarget.patient_id}/identify`, {
        method: 'PATCH',
        body: idForm,
      });
      setMsg(`Patient ${identifyTarget.patient_no} identified as "${idForm.name}".`);
      setIdentifyTarget(null);
      setIdForm({ name: '', ssn: '', sex: 'M', birth_date: '', phone: '', address: '', medical_history: '' });
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  const tabStyle = (active, urgent = false) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    padding: '10px 16px',
    borderRadius: 9999,
    border: `1.5px solid ${active ? (urgent ? '#dc0100' : '#09227d') : 'var(--color-border)'}`,
    background: active ? (urgent ? '#dc0100' : '#09227d') : '#ffffff',
    color: active ? '#ffffff' : urgent ? '#dc0100' : '#121d35',
    fontFamily: 'var(--font-heading)',
    fontWeight: 700,
    fontSize: 13.5,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  });

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Fast ER Patient Intake &amp; Visits</h1>
      <p style={{ color: '#6c757d', margin: '0 0 22px' }}>
        Register a patient and open an ER visit in <strong>one step</strong> — patient numbers
        auto-generate automatically.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {/* Unified 1-Step ER Intake Card */}
      <div className="card" style={{ marginBottom: 26 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          <button type="button" style={tabStyle(mode === 'new')} onClick={() => setMode('new')}>
            <UserPlus size={15} /> New Patient + ER Visit
          </button>
          <button
            type="button"
            style={tabStyle(mode === 'unidentified', true)}
            onClick={() => setMode('unidentified')}
          >
            <Zap size={15} /> Fast Unidentified Arrival
          </button>
          <button
            type="button"
            style={tabStyle(mode === 'returning')}
            onClick={() => setMode('returning')}
          >
            <Search size={15} /> Returning Patient
          </button>
        </div>

        <form onSubmit={handleQuickIntake} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'new' && (
            <>
              <div className="form-grid-3">
                <div className="field">
                  <label>Full Name *</label>
                  <input
                    required
                    placeholder="e.g. Karim Adel"
                    value={intake.name}
                    onChange={(e) => setIntake({ ...intake, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>SSN (optional)</label>
                  <input
                    placeholder="14-digit ID"
                    value={intake.ssn}
                    onChange={(e) => setIntake({ ...intake, ssn: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Patient No (auto if blank)</label>
                  <input
                    placeholder="Auto: PAT-2026-XXX"
                    value={intake.patient_no}
                    onChange={(e) => setIntake({ ...intake, patient_no: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label>Sex</label>
                  <select
                    value={intake.sex}
                    onChange={(e) => setIntake({ ...intake, sex: e.target.value })}
                  >
                    <option value="M">M</option>
                    <option value="F">F</option>
                  </select>
                </div>
                <div className="field">
                  <label>Birth Date</label>
                  <input
                    type="date"
                    value={intake.birth_date}
                    onChange={(e) => setIntake({ ...intake, birth_date: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Phone</label>
                  <input
                    placeholder="010-xxxx-xxxx"
                    value={intake.phone}
                    onChange={(e) => setIntake({ ...intake, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Medical History / Allergies</label>
                  <input
                    placeholder="e.g. Asthma, Type 2 Diabetes..."
                    value={intake.medical_history}
                    onChange={(e) => setIntake({ ...intake, medical_history: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Arrival Mode *</label>
                  <select
                    value={intake.arrival_mode}
                    onChange={(e) => setIntake({ ...intake, arrival_mode: e.target.value })}
                  >
                    <option value="Ambulance">Ambulance</option>
                    <option value="Walk-in">Walk-in</option>
                    <option value="Transfer">Transfer</option>
                    <option value="Police">Police</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {mode === 'unidentified' && (
            <div
              style={{
                background: '#fff4f4',
                border: '1px solid #ffe5e5',
                borderRadius: 14,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#dc0100' }}>
                Fast Trauma Intake — Name, SSN, and payment are skipped. A unique Patient No will be
                auto-assigned and you can identify the patient later.
              </div>
              <div className="form-grid-2">
                <div className="field">
                  <label>Estimated Sex</label>
                  <select
                    value={intake.sex}
                    onChange={(e) => setIntake({ ...intake, sex: e.target.value })}
                  >
                    <option value="M">M</option>
                    <option value="F">F</option>
                  </select>
                </div>
                <div className="field">
                  <label>Arrival Mode *</label>
                  <select
                    value={intake.arrival_mode}
                    onChange={(e) => setIntake({ ...intake, arrival_mode: e.target.value })}
                  >
                    <option value="Ambulance">Ambulance</option>
                    <option value="Police">Police</option>
                    <option value="Transfer">Transfer</option>
                    <option value="Walk-in">Walk-in</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {mode === 'returning' && (
            <div className="form-grid-3">
              <div className="field">
                <label>Search Patient (Name / No / SSN)</label>
                <input
                  placeholder="Type to filter..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Select Patient *</label>
                <select
                  required
                  value={intake.patient_id}
                  onChange={(e) => setIntake({ ...intake, patient_id: e.target.value })}
                >
                  <option value="">-- Choose Patient ({filteredPatients.length}) --</option>
                  {filteredPatients.map((p) => (
                    <option key={p.person_id} value={p.person_id}>
                      {p.patient_no} — {p.name || 'Unidentified Patient'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Arrival Mode *</label>
                <select
                  value={intake.arrival_mode}
                  onChange={(e) => setIntake({ ...intake, arrival_mode: e.target.value })}
                >
                  <option value="Ambulance">Ambulance</option>
                  <option value="Walk-in">Walk-in</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Police">Police</option>
                </select>
              </div>
            </div>
          )}

          {/* Quick Complaint Chips + Textbox */}
          <div className="field">
            <label>Chief Complaint (tap quick chips or type)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              {COMPLAINT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => addComplaintChip(chip)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 9999,
                    border: '1px solid var(--color-border)',
                    background: '#f5f7ff',
                    color: '#09227d',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + {chip}
                </button>
              ))}
            </div>
            <input
              placeholder="Primary symptoms on arrival..."
              value={intake.chief_complaint}
              onChange={(e) => setIntake({ ...intake, chief_complaint: e.target.value })}
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className={mode === 'unidentified' ? 'btn btn-accent' : 'btn btn-primary'}
            >
              {mode === 'unidentified' ? <Zap size={16} /> : <UserPlus size={16} />}
              {submitting
                ? 'Admitting...'
                : mode === 'unidentified'
                ? 'Admit Unidentified Patient Now'
                : mode === 'returning'
                ? 'Start ER Visit'
                : 'Register Patient & Start ER Visit'}
            </button>
          </div>
        </form>
      </div>

      {/* Departure Box */}
      {departVisitId && (
        <div className="card" style={{ marginBottom: 24, borderColor: '#dc0100', background: '#fff4f4' }}>
          <h3 style={{ fontSize: 17, marginBottom: 12 }}>
            Record Departure for ER Visit #{departVisitId}
          </h3>
          <form onSubmit={handleDepart} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
            <div className="field" style={{ minWidth: 200 }}>
              <label>Disposition *</label>
              <select
                value={depForm.disposition}
                onChange={(e) => setDepForm({ ...depForm, disposition: e.target.value })}
              >
                <option value="Discharged">Discharged</option>
                <option value="Admitted">Admitted</option>
                <option value="Transferred">Transferred</option>
                <option value="Left Without Being Seen">Left Without Being Seen</option>
                <option value="Deceased">Deceased</option>
              </select>
            </div>
            <div className="field" style={{ flex: 1, minWidth: 220 }}>
              <label>Destination (required for Admitted / Transferred)</label>
              <input
                value={depForm.destination}
                onChange={(e) => setDepForm({ ...depForm, destination: e.target.value })}
                placeholder="e.g. Cardiac ICU - Room C-201"
              />
            </div>
            <button type="submit" className="btn btn-accent btn-sm">
              Confirm Departure
            </button>
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              onClick={() => setDepartVisitId(null)}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* All ER Visits Table */}
      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>All ER Visits</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit #</th>
                <th>Patient</th>
                <th>Mode</th>
                <th>Chief Complaint</th>
                <th>Status</th>
                <th>Disposition / Destination</th>
                <th>Actions</th>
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
                    <span className={`badge ${v.status === 'Active' ? 'badge-red' : 'badge-green'}`}>
                      {v.status}
                    </span>
                  </td>
                  <td>
                    {v.disposition ? `${v.disposition}${v.destination ? ` (${v.destination})` : ''}` : '—'}
                  </td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {v.is_unidentified && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setIdentifyTarget(v)}
                      >
                        <UserCheck size={14} /> Identify
                      </button>
                    )}
                    {v.status === 'Active' && (
                      <button
                        className="btn btn-outline-dark btn-sm"
                        onClick={() => setDepartVisitId(v.visit_id)}
                      >
                        <LogOut size={14} /> Depart
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Identify Unidentified Patient Modal */}
      {identifyTarget && (
        <div
          onClick={() => setIdentifyTarget(null)}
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
            style={{ width: '100%', maxWidth: 540, borderRadius: 22, padding: '24px 26px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: 20, color: '#09227d' }}>
                  Identify Patient ({identifyTarget.patient_no})
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6c757d' }}>
                  Updates PERSON &amp; PATIENT and marks identity as confirmed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIdentifyTarget(null)}
                style={{ background: '#f5f7ff', border: 'none', borderRadius: 10, padding: 7, cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleIdentifySubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label>Full Name *</label>
                  <input
                    required
                    value={idForm.name}
                    onChange={(e) => setIdForm({ ...idForm, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>SSN</label>
                  <input
                    value={idForm.ssn}
                    onChange={(e) => setIdForm({ ...idForm, ssn: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid-3">
                <div className="field">
                  <label>Sex</label>
                  <select value={idForm.sex} onChange={(e) => setIdForm({ ...idForm, sex: e.target.value })}>
                    <option value="M">M</option>
                    <option value="F">F</option>
                  </select>
                </div>
                <div className="field">
                  <label>Birth Date</label>
                  <input
                    type="date"
                    value={idForm.birth_date}
                    onChange={(e) => setIdForm({ ...idForm, birth_date: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Phone</label>
                  <input
                    value={idForm.phone}
                    onChange={(e) => setIdForm({ ...idForm, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Address</label>
                <input
                  value={idForm.address}
                  onChange={(e) => setIdForm({ ...idForm, address: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setIdentifyTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  <UserCheck size={15} /> Save Identity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

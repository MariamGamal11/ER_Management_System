import React, { useEffect, useState } from 'react';
import { UserPlus, PlusCircle, LogOut } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function VisitsPage() {
  const [patients, setPatients] = useState([]);
  const [visits, setVisits] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [pForm, setPForm] = useState({
    patient_no: '',
    name: '',
    ssn: '',
    sex: 'M',
    birth_date: '',
    phone: '',
    address: '',
    medical_history: '',
    is_unidentified: false,
  });

  const [vForm, setVForm] = useState({
    patient_id: '',
    arrival_mode: 'Ambulance',
    chief_complaint: '',
  });

  const [departVisitId, setDepartVisitId] = useState(null);
  const [depForm, setDepForm] = useState({
    disposition: 'Discharged',
    destination: '',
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

  async function handleCreatePatient(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest('/visits/patients', { method: 'POST', body: pForm });
      setMsg(`Patient ${res.patient_no} registered (person_id #${res.person_id}).`);
      setPForm({
        patient_no: '',
        name: '',
        ssn: '',
        sex: 'M',
        birth_date: '',
        phone: '',
        address: '',
        medical_history: '',
        is_unidentified: false,
      });
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleStartVisit(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest('/visits', { method: 'POST', body: vForm });
      setMsg(`ER Visit #${res.visit_id} started.`);
      setVForm({ patient_id: '', arrival_mode: 'Ambulance', chief_complaint: '' });
      loadAll();
    } catch (e2) {
      setErr(e2.message);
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

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Patients &amp; ER Visits</h1>
      <p style={{ color: '#6c757d', margin: '0 0 24px' }}>
        Register identified or unidentified emergency patients and manage ER visits from arrival to
        departure.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 22,
          marginBottom: 28,
        }}
      >
        {/* Register Patient */}
        <div className="card">
          <h2 style={{ fontSize: 19, marginBottom: 14 }}>Register Patient</h2>
          <form onSubmit={handleCreatePatient} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, color: '#dc0100' }}>
              <input
                type="checkbox"
                checked={pForm.is_unidentified}
                onChange={(e) => setPForm({ ...pForm, is_unidentified: e.target.checked })}
              />
              Unidentified Emergency Patient (name/SSN optional)
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field">
                <label>Patient No *</label>
                <input
                  required
                  placeholder="PAT-2026-010"
                  value={pForm.patient_no}
                  onChange={(e) => setPForm({ ...pForm, patient_no: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Sex</label>
                <select value={pForm.sex} onChange={(e) => setPForm({ ...pForm, sex: e.target.value })}>
                  <option value="M">M</option>
                  <option value="F">F</option>
                </select>
              </div>
            </div>

            {!pForm.is_unidentified && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
                  <div className="field">
                    <label>Full Name *</label>
                    <input
                      required
                      value={pForm.name}
                      onChange={(e) => setPForm({ ...pForm, name: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>SSN</label>
                    <input
                      value={pForm.ssn}
                      onChange={(e) => setPForm({ ...pForm, ssn: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="field">
                    <label>Birth Date</label>
                    <input
                      type="date"
                      value={pForm.birth_date}
                      onChange={(e) => setPForm({ ...pForm, birth_date: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Phone</label>
                    <input
                      value={pForm.phone}
                      onChange={(e) => setPForm({ ...pForm, phone: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="field">
              <label>Medical History</label>
              <input
                value={pForm.medical_history}
                onChange={(e) => setPForm({ ...pForm, medical_history: e.target.value })}
                placeholder="Allergies, chronic conditions..."
              />
            </div>

            <button type="submit" className="btn btn-primary btn-sm">
              <UserPlus size={15} /> Register Patient
            </button>
          </form>
        </div>

        {/* Start ER Visit */}
        <div className="card">
          <h2 style={{ fontSize: 19, marginBottom: 14 }}>Start New ER Visit</h2>
          <form onSubmit={handleStartVisit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>Select Patient *</label>
              <select
                required
                value={vForm.patient_id}
                onChange={(e) => setVForm({ ...vForm, patient_id: e.target.value })}
              >
                <option value="">-- Choose Patient --</option>
                {patients.map((p) => (
                  <option key={p.person_id} value={p.person_id}>
                    {p.patient_no} — {p.name || 'Unidentified Patient'}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Arrival Mode *</label>
              <select
                value={vForm.arrival_mode}
                onChange={(e) => setVForm({ ...vForm, arrival_mode: e.target.value })}
              >
                <option value="Ambulance">Ambulance</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Transfer">Transfer</option>
                <option value="Police">Police</option>
              </select>
            </div>

            <div className="field">
              <label>Chief Complaint</label>
              <textarea
                rows={3}
                value={vForm.chief_complaint}
                onChange={(e) => setVForm({ ...vForm, chief_complaint: e.target.value })}
                placeholder="Primary symptoms on arrival..."
              />
            </div>

            <button type="submit" className="btn btn-accent btn-sm">
              <PlusCircle size={15} /> Start ER Visit
            </button>
          </form>
        </div>
      </div>

      {/* Departure Modal Box */}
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

      {/* Visits Table */}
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
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visits.map((v) => (
                <tr key={v.visit_id}>
                  <td><strong>#{v.visit_id}</strong></td>
                  <td>
                    {v.patient_name} <span className="badge badge-gray">{v.patient_no}</span>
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
                  <td>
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
    </div>
  );
}

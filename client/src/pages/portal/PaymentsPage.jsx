import React, { useEffect, useState } from 'react';
import { CreditCard, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [visits, setVisits] = useState([]);
  const [form, setForm] = useState({ visit_id: '', amount: '', method: 'Card', status: 'Paid' });
  const [refundId, setRefundId] = useState(null);
  const [refundForm, setRefundForm] = useState({ refund_amount: '', refund_reason: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadAll() {
    try {
      const [p, v] = await Promise.all([apiRequest('/payments'), apiRequest('/visits')]);
      setPayments(p);
      setVisits(v);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest('/payments', { method: 'POST', body: form });
      setMsg(`Payment #${res.payment_id} recorded (${res.status}).`);
      setForm({ visit_id: '', amount: '', method: 'Card', status: 'Paid' });
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleRefund(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/payments/${refundId}/refund`, { method: 'PATCH', body: refundForm });
      setMsg(`Refund processed for Payment #${refundId}.`);
      setRefundId(null);
      setRefundForm({ refund_amount: '', refund_reason: '' });
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleStatusChange(id, status) {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/payments/${id}/status`, { method: 'PATCH', body: { status } });
      setMsg(`Payment #${id} marked as ${status}.`);
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Billing, Payments &amp; Refunds</h1>
      <p style={{ color: '#6c757d', margin: '0 0 24px' }}>
        Record simulated visit payments and process partial or full refunds.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Record Payment</h2>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
          <div className="field" style={{ flex: 1, minWidth: 200 }}>
            <label>ER Visit *</label>
            <select required value={form.visit_id} onChange={(e) => setForm({ ...form, visit_id: e.target.value })}>
              <option value="">-- Select Visit --</option>
              {visits.map((v) => (
                <option key={v.visit_id} value={v.visit_id}>
                  Visit #{v.visit_id} — {v.patient_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ width: 150 }}>
            <label>Amount ($) *</label>
            <input
              required
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div className="field" style={{ width: 160 }}>
            <label>Method *</label>
            <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
              <option value="Insurance">Insurance</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <div className="field" style={{ width: 140 }}>
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            <CreditCard size={15} /> Save Payment
          </button>
        </form>
      </div>

      {refundId && (
        <div className="card" style={{ marginBottom: 24, borderColor: '#dc0100', background: '#fff4f4' }}>
          <h3 style={{ fontSize: 17, marginBottom: 12 }}>Process Refund for Payment #{refundId}</h3>
          <form onSubmit={handleRefund} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
            <div className="field" style={{ width: 160 }}>
              <label>Refund Amount *</label>
              <input
                required
                type="number"
                step="0.01"
                value={refundForm.refund_amount}
                onChange={(e) => setRefundForm({ ...refundForm, refund_amount: e.target.value })}
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 220 }}>
              <label>Refund Reason *</label>
              <input
                required
                value={refundForm.refund_reason}
                onChange={(e) => setRefundForm({ ...refundForm, refund_reason: e.target.value })}
                placeholder="Reason for refund..."
              />
            </div>
            <button type="submit" className="btn btn-accent btn-sm">
              Confirm Refund
            </button>
            <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setRefundId(null)}>
              Cancel
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Payment Ledger</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Visit / Patient</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Refund</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.payment_id}>
                  <td><strong>#{p.payment_id}</strong></td>
                  <td>Visit #{p.visit_id} — {p.patient_name}</td>
                  <td><strong>${Number(p.amount).toFixed(2)}</strong></td>
                  <td>{p.method}</td>
                  <td>
                    <span
                      className={`badge ${
                        p.status === 'Paid'
                          ? 'badge-green'
                          : p.status === 'Refunded'
                          ? 'badge-red'
                          : 'badge-amber'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td>
                    {p.refund_amount
                      ? `$${Number(p.refund_amount).toFixed(2)} (${p.refund_reason})`
                      : '—'}
                  </td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {p.status === 'Pending' && (
                      <>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatusChange(p.payment_id, 'Paid')}
                        >
                          <CheckCircle2 size={13} /> Mark Paid
                        </button>
                        <button
                          className="btn btn-outline-dark btn-sm"
                          onClick={() => handleStatusChange(p.payment_id, 'Cancelled')}
                        >
                          <XCircle size={13} /> Cancel
                        </button>
                      </>
                    )}
                    {p.status === 'Paid' && (
                      <button
                        className="btn btn-outline-dark btn-sm"
                        onClick={() => setRefundId(p.payment_id)}
                      >
                        <RotateCcw size={13} /> Refund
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

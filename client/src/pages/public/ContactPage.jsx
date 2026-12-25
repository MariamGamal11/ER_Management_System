import React, { useState } from 'react';
import { Send, Search, MessageSquare } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    patient_id: '',
    phone: '',
    email: '',
    request_type: 'Inquiry',
    subject: '',
    message_text: '',
  });
  const [submitMsg, setSubmitMsg] = useState('');
  const [submitErr, setSubmitErr] = useState('');

  const [trackId, setTrackId] = useState('1');
  const [trackEmail, setTrackEmail] = useState('heba@example.com');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');
  const [guestReply, setGuestReply] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitErr('');
    setSubmitMsg('');
    try {
      const res = await apiRequest('/public/tickets', { method: 'POST', body: form });
      setSubmitMsg(
        `Ticket #${res.request_id} created! Save your Ticket ID and email to track replies from our receptionists.`
      );
      setForm({
        name: '',
        patient_id: '',
        phone: '',
        email: '',
        request_type: 'Inquiry',
        subject: '',
        message_text: '',
      });
    } catch (err) {
      setSubmitErr(err.message);
    }
  }

  async function handleTrack(e) {
    e.preventDefault();
    setTrackErr('');
    try {
      const data = await apiRequest(
        `/public/tickets/track?request_id=${encodeURIComponent(trackId)}&email=${encodeURIComponent(trackEmail)}`
      );
      setTracked(data);
    } catch (err) {
      setTracked(null);
      setTrackErr(err.message);
    }
  }

  async function handleGuestReply(e) {
    e.preventDefault();
    if (!guestReply.trim() || !tracked) return;
    try {
      await apiRequest(`/public/tickets/${tracked.ticket.request_id}/messages`, {
        method: 'POST',
        body: { email: trackEmail, message_text: guestReply },
      });
      setGuestReply('');
      const refreshed = await apiRequest(
        `/public/tickets/track?request_id=${encodeURIComponent(tracked.ticket.request_id)}&email=${encodeURIComponent(trackEmail)}`
      );
      setTracked(refreshed);
    } catch (err) {
      setTrackErr(err.message);
    }
  }

  return (
    <div>
      <section style={{ background: 'var(--color-alternate)', padding: '56px 0 44px', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <span className="badge badge-red" style={{ marginBottom: 12 }}>
            Emergency Family &amp; Visitor Desk
          </span>
          <h1 style={{ fontSize: 'clamp(32px, 3.6vw, 48px)', marginBottom: 12 }}>
            Family &amp; Emergency Support Tickets
          </h1>
          <p style={{ maxWidth: 660, fontSize: 17, color: '#364159', margin: 0 }}>
            Patient family members and visitors can open a support ticket with the patient&apos;s ID
            to request updates, discharge documents, or urgent assistance — no login required.
          </p>
        </div>
      </section>

      <section style={{ padding: '52px 0 84px' }}>
        <div
          className="container responsive-2col"
          style={{
            gap: 28,
            alignItems: 'start',
          }}
        >
          {/* Open New Ticket */}
          <div className="card">
            <h2 style={{ fontSize: 24, marginBottom: 6 }}>Open a Family / Visitor Ticket</h2>
            <p style={{ fontSize: 14, color: '#6c757d', margin: '0 0 20px' }}>
              No account required. Include the Patient ID if you are inquiring on behalf of a
              family member currently in the ER.
            </p>

            {submitErr && <div className="alert alert-error">{submitErr}</div>}
            {submitMsg && <div className="alert alert-success">{submitMsg}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label>Your Full Name (Family / Visitor) *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Heba Nabil"
                  />
                </div>
                <div className="field">
                  <label>Patient ID / Number (optional)</label>
                  <input
                    value={form.patient_id}
                    onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    placeholder="e.g. PAT-2026-001"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="field">
                  <label>Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="010-xxxx-xxxx"
                  />
                </div>
              </div>

              <div className="form-grid-2-wide">
                <div className="field">
                  <label>Request Type *</label>
                  <select
                    value={form.request_type}
                    onChange={(e) => setForm({ ...form, request_type: e.target.value })}
                  >
                    <option value="Inquiry">Inquiry</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Feedback">Feedback</option>
                    <option value="Support">Support</option>
                  </select>
                </div>
                <div className="field">
                  <label>Subject *</label>
                  <input
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Brief summary"
                  />
                </div>
              </div>

              <div className="field">
                <label>Message *</label>
                <textarea
                  required
                  rows={4}
                  value={form.message_text}
                  onChange={(e) => setForm({ ...form, message_text: e.target.value })}
                  placeholder="Write your message here..."
                />
              </div>

              <button type="submit" className="btn btn-accent">
                <Send size={16} /> Submit Ticket
              </button>
            </form>
          </div>

          {/* Track Existing Ticket */}
          <div className="card">
            <h2 style={{ fontSize: 24, marginBottom: 6 }}>Track Existing Ticket</h2>
            <p style={{ fontSize: 14, color: '#6c757d', margin: '0 0 20px' }}>
              Try seeded ticket <strong>#1</strong> with <strong>heba@example.com</strong> to view a
              live conversation thread.
            </p>

            {trackErr && <div className="alert alert-error">{trackErr}</div>}

            <form onSubmit={handleTrack} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
              <input
                required
                type="number"
                placeholder="Ticket #"
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                style={{ width: 105, padding: '10px 12px', borderRadius: 12, border: '1.5px solid var(--color-border)' }}
              />
              <input
                required
                type="email"
                placeholder="Email address"
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                style={{ flex: 1, minWidth: 160, padding: '10px 12px', borderRadius: 12, border: '1.5px solid var(--color-border)' }}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Search size={15} /> Track
              </button>
            </form>

            {tracked && (
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong>
                    #{tracked.ticket.request_id}: {tracked.ticket.subject}
                  </strong>
                  <span className="badge badge-navy">{tracked.ticket.status}</span>
                </div>
                <div style={{ fontSize: 13, color: '#6c757d', marginBottom: 16 }}>
                  Assigned Receptionist: <strong>{tracked.ticket.receptionist_name || 'Unassigned'}</strong>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                  {tracked.messages.map((m) => {
                    const isGuest = m.sender_receptionist_id === null;
                    return (
                      <div
                        key={m.message_id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 14,
                          background: isGuest ? '#f5f7ff' : '#fff4f4',
                          border: `1px solid ${isGuest ? '#e4e9f5' : '#ffe5e5'}`,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: isGuest ? '#09227d' : '#dc0100' }}>
                            <MessageSquare size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                            {isGuest ? 'Guest' : `${m.sender_name} (Receptionist)`}
                          </span>
                          <span style={{ fontSize: 11.5, color: '#6c757d' }}>
                            {new Date(m.sent_at).toLocaleString()}
                          </span>
                        </div>
                        <div style={{ fontSize: 14 }}>{m.message_text}</div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleGuestReply} style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={guestReply}
                    onChange={(e) => setGuestReply(e.target.value)}
                    placeholder="Add a follow-up message..."
                    style={{ flex: 1, padding: '10px 12px', borderRadius: 12, border: '1.5px solid var(--color-border)' }}
                  />
                  <button type="submit" className="btn btn-accent btn-sm">
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

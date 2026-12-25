import React, { useEffect, useState } from 'react';
import { MessageSquare, Hand, Send } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function TicketsPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('In Progress');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadTickets() {
    try {
      const list = await apiRequest('/tickets');
      setTickets(list);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function openTicket(ticket) {
    setSelected(ticket);
    setReplyStatus(ticket.status);
    try {
      const msgs = await apiRequest(`/tickets/${ticket.request_id}/messages`);
      setMessages(msgs);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function handleClaim(id) {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/tickets/${id}/claim`, { method: 'PATCH' });
      setMsg(`Ticket #${id} claimed by you.`);
      loadTickets();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleReply(e) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/tickets/${selected.request_id}/reply`, {
        method: 'POST',
        body: { message_text: replyText, status: replyStatus },
      });
      setReplyText('');
      setMsg('Reply posted.');
      await loadTickets();
      await openTicket({ ...selected, status: replyStatus });
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Guest Support Tickets</h1>
      <p style={{ color: '#6c757d', margin: '0 0 24px' }}>
        Only <strong>Receptionists</strong> can claim tickets and post replies. Replies preserve
        their original author even if a ticket is reassigned.
      </p>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 22,
          alignItems: 'start',
        }}
      >
        <div className="card data-table-wrap" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Guest / Subject</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.request_id}>
                  <td><strong>#{t.request_id}</strong></td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{t.subject}</div>
                    <div style={{ fontSize: 12.5, color: '#6c757d' }}>
                      {t.name} ({t.request_type}) • {t.message_count} msgs
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        t.status === 'Open'
                          ? 'badge-red'
                          : t.status === 'Resolved'
                          ? 'badge-green'
                          : 'badge-navy'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td>{t.receptionist_name || <span style={{ color: '#dc0100' }}>Unassigned</span>}</td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-outline-dark btn-sm" onClick={() => openTicket(t)}>
                      <MessageSquare size={13} /> View
                    </button>
                    {user?.role === 'Receptionist' && (
                      <button className="btn btn-primary btn-sm" onClick={() => handleClaim(t.request_id)}>
                        <Hand size={13} /> Claim
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          {selected ? (
            <>
              <h2 style={{ fontSize: 19, marginBottom: 4 }}>
                Ticket #{selected.request_id}: {selected.subject}
              </h2>
              <div style={{ fontSize: 13, color: '#6c757d', marginBottom: 16 }}>
                From {selected.name} ({selected.email || selected.phone || 'no contact'})
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
                {messages.map((m) => {
                  const isGuest = m.sender_receptionist_id === null;
                  return (
                    <div
                      key={m.message_id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 12,
                        background: isGuest ? '#f5f7ff' : '#fff4f4',
                        border: `1px solid ${isGuest ? '#e4e9f5' : '#ffe5e5'}`,
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: isGuest ? '#09227d' : '#dc0100' }}>
                        {isGuest ? 'Guest' : `${m.sender_name} (Receptionist)`}
                      </div>
                      <div style={{ fontSize: 14, marginTop: 3 }}>{m.message_text}</div>
                    </div>
                  );
                })}
              </div>

              {user?.role === 'Receptionist' && (
                <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="field">
                    <label>Update Status</label>
                    <select value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Reply Message</label>
                    <textarea
                      required
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write receptionist response..."
                    />
                  </div>
                  <button type="submit" className="btn btn-accent btn-sm">
                    <Send size={14} /> Send Reply
                  </button>
                </form>
              )}
            </>
          ) : (
            <div style={{ color: '#6c757d', textAlign: 'center', padding: 36 }}>
              Select a ticket on the left to inspect its conversation thread.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

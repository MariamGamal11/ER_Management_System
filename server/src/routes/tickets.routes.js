const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/tickets - List all contact requests with message counts
router.get('/', async (req, res, next) => {
  try {
    const [tickets] = await pool.query(
      `SELECT
          CR.request_id,
          CR.name,
          CR.phone,
          CR.email,
          CR.request_type,
          CR.subject,
          CR.submitted_at,
          CR.status,
          CR.receptionist_id,
          P.name AS receptionist_name,
          COUNT(CM.message_id) AS message_count
       FROM CONTACT_REQUEST AS CR
       LEFT JOIN PERSON AS P ON CR.receptionist_id = P.person_id
       LEFT JOIN CONTACT_MESSAGE AS CM ON CR.request_id = CM.request_id
       GROUP BY CR.request_id, CR.name, CR.phone, CR.email, CR.request_type, CR.subject, CR.submitted_at, CR.status, CR.receptionist_id, P.name
       ORDER BY CR.submitted_at DESC`
    );
    return res.json(tickets);
  } catch (err) {
    return next(err);
  }
});

// GET /api/tickets/:id/messages - Get full conversation thread
router.get('/:id/messages', async (req, res, next) => {
  try {
    const [messages] = await pool.query(
      `SELECT
          CM.message_id,
          CM.request_id,
          CM.sender_receptionist_id,
          COALESCE(P.name, 'Guest') AS sender_name,
          CM.message_text,
          CM.sent_at
       FROM CONTACT_MESSAGE AS CM
       LEFT JOIN PERSON AS P ON CM.sender_receptionist_id = P.person_id
       WHERE CM.request_id = ?
       ORDER BY CM.sent_at ASC`,
      [Number(req.params.id)]
    );
    return res.json(messages);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/tickets/:id/claim - Receptionist claims/assigns ticket to themselves
router.patch('/:id/claim', requireRole('Receptionist'), async (req, res, next) => {
  try {
    const requestId = Number(req.params.id);
    const [result] = await pool.query(
      `UPDATE CONTACT_REQUEST
       SET receptionist_id = ?,
           status = CASE WHEN status = 'Open' THEN 'In Progress' ELSE status END
       WHERE request_id = ?`,
      [req.user.person_id, requestId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Contact ticket not found.' });
    }
    return res.json({ request_id: requestId, receptionist_id: req.user.person_id });
  } catch (err) {
    return next(err);
  }
});

// POST /api/tickets/:id/reply - Receptionist posts a reply (retains original author)
router.post('/:id/reply', requireRole('Receptionist'), async (req, res, next) => {
  try {
    const requestId = Number(req.params.id);
    const { message_text, status } = req.body || {};
    if (!message_text || !message_text.trim()) {
      return res.status(400).json({ error: 'message_text is required.' });
    }

    const [msgRes] = await pool.query(
      `INSERT INTO CONTACT_MESSAGE (request_id, sender_receptionist_id, message_text)
       VALUES (?, ?, ?)`,
      [requestId, req.user.person_id, message_text.trim()]
    );

    const validStatuses = ['Open', 'In Progress', 'Resolved', 'Closed'];
    if (status && validStatuses.includes(status)) {
      await pool.query('UPDATE CONTACT_REQUEST SET status = ? WHERE request_id = ?', [
        status,
        requestId,
      ]);
    }

    return res.status(201).json({ message_id: msgRes.insertId });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/tickets/:id/status - Receptionist updates ticket status
router.patch('/:id/status', requireRole('Receptionist'), async (req, res, next) => {
  try {
    const requestId = Number(req.params.id);
    const { status } = req.body || {};
    const validStatuses = ['Open', 'In Progress', 'Resolved', 'Closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Allowed: ${validStatuses.join(', ')}` });
    }
    await pool.query('UPDATE CONTACT_REQUEST SET status = ? WHERE request_id = ?', [
      status,
      requestId,
    ]);
    return res.json({ request_id: requestId, status });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

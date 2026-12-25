const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/payments - List all payments
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT
          PAY.payment_id,
          PAY.visit_id,
          PT.patient_no,
          COALESCE(P.name, 'Unidentified Patient') AS patient_name,
          PAY.amount,
          PAY.method,
          PAY.status,
          PAY.paid_at,
          PAY.refund_amount,
          PAY.refund_reason,
          PAY.refunded_at
       FROM PAYMENT AS PAY
       INNER JOIN ER_VISIT AS V ON PAY.visit_id = V.visit_id
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS P ON PT.person_id = P.person_id
       ORDER BY PAY.payment_id DESC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// POST /api/payments - Create a payment for an ER visit (Receptionist or Admin only)
router.post('/', requireRole('Receptionist', 'Admin'), async (req, res, next) => {
  try {
    const { visit_id, amount, method, status } = req.body || {};
    const validMethods = ['Cash', 'Card', 'Insurance', 'Bank Transfer'];
    const validStatuses = ['Pending', 'Paid', 'Cancelled'];

    if (!visit_id || amount === undefined || !method) {
      return res.status(400).json({ error: 'visit_id, amount, and method are required.' });
    }
    if (Number(amount) < 0) {
      return res.status(400).json({ error: 'Payment amount cannot be negative.' });
    }
    if (!validMethods.includes(method)) {
      return res.status(400).json({ error: `Invalid payment method. Allowed: ${validMethods.join(', ')}` });
    }

    const finalStatus = status && validStatuses.includes(status) ? status : 'Paid';
    const paidAt = finalStatus === 'Paid' ? new Date() : null;

    const [result] = await pool.query(
      `INSERT INTO PAYMENT (visit_id, amount, method, status, paid_at)
       VALUES (?, ?, ?, ?, ?)`,
      [Number(visit_id), Number(amount), method, finalStatus, paidAt]
    );

    return res.status(201).json({ payment_id: result.insertId, status: finalStatus });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/payments/:id/status - Mark a Pending payment as Paid or Cancelled (Receptionist or Admin)
router.patch('/:id/status', requireRole('Receptionist', 'Admin'), async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);
    const { status } = req.body || {};
    if (!['Paid', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: "Status must be 'Paid' or 'Cancelled'." });
    }

    const [result] = await pool.query(
      `UPDATE PAYMENT
       SET status = ?,
           paid_at = CASE WHEN ? = 'Paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) ELSE paid_at END
       WHERE payment_id = ?`,
      [status, status, paymentId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }
    return res.json({ payment_id: paymentId, status });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/payments/:id/refund - Simulate a refund (Receptionist or Admin only)
router.patch('/:id/refund', requireRole('Receptionist', 'Admin'), async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);
    const { refund_amount, refund_reason } = req.body || {};

    const [[payment]] = await pool.query(
      'SELECT payment_id, amount, status FROM PAYMENT WHERE payment_id = ?',
      [paymentId]
    );
    if (!payment) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    const refAmt = Number(refund_amount);
    if (Number.isNaN(refAmt) || refAmt < 0 || refAmt > Number(payment.amount)) {
      return res.status(400).json({
        error: `refund_amount must be between 0 and ${payment.amount}.`,
      });
    }
    if (!refund_reason || !refund_reason.trim()) {
      return res.status(400).json({ error: 'refund_reason is required.' });
    }

    await pool.query(
      `UPDATE PAYMENT
       SET status = 'Refunded', refund_amount = ?, refund_reason = ?, refunded_at = CURRENT_TIMESTAMP
       WHERE payment_id = ?`,
      [refAmt, refund_reason.trim(), paymentId]
    );

    return res.json({ payment_id: paymentId, status: 'Refunded', refund_amount: refAmt });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

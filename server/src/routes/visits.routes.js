const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/visits/patients - List all patients
router.get('/patients', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT
          PT.person_id,
          PT.patient_no,
          P.ssn,
          P.name,
          P.sex,
          P.birth_date,
          PT.phone,
          PT.address,
          PT.medical_history,
          PT.is_unidentified
       FROM PATIENT AS PT
       INNER JOIN PERSON AS P ON PT.person_id = P.person_id
       ORDER BY PT.person_id DESC`
    );
    return res.json(rows.map((r) => ({ ...r, is_unidentified: Boolean(r.is_unidentified) })));
  } catch (err) {
    return next(err);
  }
});

// POST /api/visits/patients - Register identified or unidentified patient
router.post('/patients', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      ssn,
      name,
      sex,
      birth_date,
      patient_no,
      phone,
      address,
      medical_history,
      is_unidentified,
    } = req.body || {};

    if (!patient_no) {
      return res.status(400).json({ error: 'patient_no is required (e.g. PAT-2026-010).' });
    }
    if (sex && !['M', 'F'].includes(sex)) {
      return res.status(400).json({ error: "sex must be 'M' or 'F'." });
    }
    const unid = Boolean(is_unidentified);
    if (!unid && !name) {
      return res.status(400).json({ error: 'Name is required for identified patients.' });
    }

    await conn.beginTransaction();

    const [pRes] = await conn.query(
      `INSERT INTO PERSON (ssn, name, sex, birth_date) VALUES (?, ?, ?, ?)`,
      [ssn || null, name || null, sex || null, birth_date || null]
    );
    const personId = pRes.insertId;

    await conn.query(
      `INSERT INTO PATIENT (person_id, patient_no, phone, address, medical_history, is_unidentified)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [personId, patient_no.trim(), phone || null, address || null, medical_history || null, unid]
    );

    await conn.commit();
    return res.status(201).json({ person_id: personId, patient_no: patient_no.trim() });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// GET /api/visits - List all ER visits with patient & latest triage info
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const whereClause = status ? 'WHERE V.status = ?' : '';
    const params = status ? [status] : [];

    const [rows] = await pool.query(
      `SELECT
          V.visit_id,
          V.arrival_time,
          V.arrival_mode,
          V.chief_complaint,
          V.status,
          V.departure_time,
          V.disposition,
          V.destination,
          V.patient_id,
          PT.patient_no,
          COALESCE(P.name, 'Unidentified Patient') AS patient_name,
          PT.is_unidentified,
          (SELECT TA.triage_level
             FROM TRIAGE_ASSESSMENT AS TA
             WHERE TA.visit_id = V.visit_id
             ORDER BY TA.assessed_at DESC
             LIMIT 1) AS latest_triage_level
       FROM ER_VISIT AS V
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS P ON PT.person_id = P.person_id
       ${whereClause}
       ORDER BY V.arrival_time DESC`,
      params
    );

    return res.json(rows.map((r) => ({ ...r, is_unidentified: Boolean(r.is_unidentified) })));
  } catch (err) {
    return next(err);
  }
});

// POST /api/visits - Start an ER visit immediately (no bed/payment/identity required)
router.post('/', async (req, res, next) => {
  try {
    const { patient_id, arrival_mode, chief_complaint } = req.body || {};
    const validModes = ['Ambulance', 'Walk-in', 'Transfer', 'Police'];

    if (!patient_id || !arrival_mode) {
      return res.status(400).json({ error: 'patient_id and arrival_mode are required.' });
    }
    if (!validModes.includes(arrival_mode)) {
      return res.status(400).json({ error: `Invalid arrival_mode. Allowed: ${validModes.join(', ')}` });
    }

    const [result] = await pool.query(
      `INSERT INTO ER_VISIT (arrival_mode, chief_complaint, status, patient_id)
       VALUES (?, ?, 'Active', ?)`,
      [arrival_mode, chief_complaint || null, Number(patient_id)]
    );

    return res.status(201).json({ visit_id: result.insertId, status: 'Active' });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/visits/:id/depart - Record visit departure, disposition, and destination
router.patch('/:id/depart', async (req, res, next) => {
  try {
    const visitId = Number(req.params.id);
    const { departure_time, disposition, destination, status } = req.body || {};
    const validDispositions = [
      'Discharged',
      'Admitted',
      'Transferred',
      'Left Without Being Seen',
      'Deceased',
    ];
    const validStatuses = ['Completed', 'Cancelled'];

    if (!disposition || !validDispositions.includes(disposition)) {
      return res.status(400).json({
        error: `Valid disposition required (${validDispositions.join(', ')}).`,
      });
    }
    if (['Admitted', 'Transferred'].includes(disposition) && !destination) {
      return res.status(400).json({
        error: 'Destination is required for inpatient admission or transfer.',
      });
    }

    const [[visit]] = await pool.query(
      'SELECT visit_id, arrival_time FROM ER_VISIT WHERE visit_id = ?',
      [visitId]
    );
    if (!visit) {
      return res.status(404).json({ error: 'ER visit not found.' });
    }

    const depTime = departure_time ? new Date(departure_time) : new Date();
    if (Number.isNaN(depTime.getTime()) || depTime < new Date(visit.arrival_time)) {
      return res.status(400).json({
        error: 'departure_time cannot be earlier than arrival_time.',
      });
    }

    const finalStatus = status && validStatuses.includes(status) ? status : 'Completed';
    await pool.query(
      `UPDATE ER_VISIT
       SET departure_time = ?, disposition = ?, destination = ?, status = ?
       WHERE visit_id = ?`,
      [depTime, disposition, destination || null, finalStatus, visitId]
    );

    return res.json({ visit_id: visitId, status: finalStatus, disposition, destination: destination || null });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

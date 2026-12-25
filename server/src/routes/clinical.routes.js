const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/clinical/vitals - List vitals records (optional ?visit_id=)
router.get('/vitals', async (req, res, next) => {
  try {
    const { visit_id } = req.query;
    const whereClause = visit_id ? 'WHERE VR.visit_id = ?' : '';
    const params = visit_id ? [Number(visit_id)] : [];

    const [rows] = await pool.query(
      `SELECT
          VR.vitals_id,
          VR.visit_id,
          VR.recorded_by,
          NP.name AS nurse_name,
          COALESCE(PP.name, 'Unidentified Patient') AS patient_name,
          PT.patient_no,
          VR.bp_sys,
          VR.bp_dia,
          VR.heart_rate,
          VR.temperature,
          VR.spo2,
          VR.recorded_at
       FROM VITALS_RECORD AS VR
       INNER JOIN NURSE AS N ON VR.recorded_by = N.person_id
       INNER JOIN PERSON AS NP ON N.person_id = NP.person_id
       INNER JOIN ER_VISIT AS V ON VR.visit_id = V.visit_id
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS PP ON PT.person_id = PP.person_id
       ${whereClause}
       ORDER BY VR.recorded_at DESC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// POST /api/clinical/vitals - ONLY NURSES can record vital signs
router.post('/vitals', requireRole('Nurse'), async (req, res, next) => {
  try {
    const { visit_id, bp_sys, bp_dia, heart_rate, temperature, spo2 } = req.body || {};
    if (!visit_id) {
      return res.status(400).json({ error: 'visit_id is required.' });
    }
    if (bp_sys !== undefined && bp_sys !== '' && Number(bp_sys) <= 0) {
      return res.status(400).json({ error: 'Systolic BP (bp_sys) must be greater than 0.' });
    }
    if (bp_dia !== undefined && bp_dia !== '' && Number(bp_dia) <= 0) {
      return res.status(400).json({ error: 'Diastolic BP (bp_dia) must be greater than 0.' });
    }
    if (heart_rate !== undefined && heart_rate !== '' && Number(heart_rate) <= 0) {
      return res.status(400).json({ error: 'Heart rate must be greater than 0.' });
    }
    if (spo2 !== undefined && spo2 !== '' && (Number(spo2) < 0 || Number(spo2) > 100)) {
      return res.status(400).json({ error: 'SpO2 must be between 0 and 100.' });
    }

    const [result] = await pool.query(
      `INSERT INTO VITALS_RECORD (visit_id, recorded_by, bp_sys, bp_dia, heart_rate, temperature, spo2)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(visit_id),
        req.user.person_id,
        bp_sys ? Number(bp_sys) : null,
        bp_dia ? Number(bp_dia) : null,
        heart_rate ? Number(heart_rate) : null,
        temperature ? Number(temperature) : null,
        spo2 ? Number(spo2) : null,
      ]
    );

    return res.status(201).json({ vitals_id: result.insertId });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/clinical/vitals/:id - ONLY NURSES can edit an existing vitals record
router.patch('/vitals/:id', requireRole('Nurse'), async (req, res, next) => {
  try {
    const vitalsId = Number(req.params.id);
    const { bp_sys, bp_dia, heart_rate, temperature, spo2 } = req.body || {};
    if (bp_sys !== undefined && bp_sys !== '' && Number(bp_sys) <= 0) {
      return res.status(400).json({ error: 'Systolic BP (bp_sys) must be greater than 0.' });
    }
    if (bp_dia !== undefined && bp_dia !== '' && Number(bp_dia) <= 0) {
      return res.status(400).json({ error: 'Diastolic BP (bp_dia) must be greater than 0.' });
    }
    if (heart_rate !== undefined && heart_rate !== '' && Number(heart_rate) <= 0) {
      return res.status(400).json({ error: 'Heart rate must be greater than 0.' });
    }
    if (spo2 !== undefined && spo2 !== '' && (Number(spo2) < 0 || Number(spo2) > 100)) {
      return res.status(400).json({ error: 'SpO2 must be between 0 and 100.' });
    }

    const [result] = await pool.query(
      `UPDATE VITALS_RECORD
       SET bp_sys = ?, bp_dia = ?, heart_rate = ?, temperature = ?, spo2 = ?, recorded_by = ?, recorded_at = CURRENT_TIMESTAMP
       WHERE vitals_id = ?`,
      [
        bp_sys ? Number(bp_sys) : null,
        bp_dia ? Number(bp_dia) : null,
        heart_rate ? Number(heart_rate) : null,
        temperature ? Number(temperature) : null,
        spo2 ? Number(spo2) : null,
        req.user.person_id,
        vitalsId,
      ]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Vitals record not found.' });
    }
    return res.json({ vitals_id: vitalsId });
  } catch (err) {
    return next(err);
  }
});

// GET /api/clinical/triage - List triage assessments (separate from vitals)
router.get('/triage', async (req, res, next) => {
  try {
    const { visit_id } = req.query;
    const whereClause = visit_id ? 'WHERE TA.visit_id = ?' : '';
    const params = visit_id ? [Number(visit_id)] : [];

    const [rows] = await pool.query(
      `SELECT
          TA.triage_id,
          TA.visit_id,
          TA.assessed_by,
          EP.name AS assessor_name,
          E.job_title AS assessor_title,
          COALESCE(PP.name, 'Unidentified Patient') AS patient_name,
          PT.patient_no,
          TA.triage_level,
          TA.assessed_at,
          TA.notes
       FROM TRIAGE_ASSESSMENT AS TA
       INNER JOIN EMPLOYEE AS E ON TA.assessed_by = E.person_id
       INNER JOIN PERSON AS EP ON E.person_id = EP.person_id
       INNER JOIN ER_VISIT AS V ON TA.visit_id = V.visit_id
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS PP ON PT.person_id = PP.person_id
       ${whereClause}
       ORDER BY TA.assessed_at DESC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// POST /api/clinical/triage - Authorized clinical staff (Nurse, Doctor, Admin) can record triage
router.post('/triage', requireRole('Nurse', 'Doctor', 'Admin'), async (req, res, next) => {
  try {
    const { visit_id, triage_level, notes } = req.body || {};
    const level = Number(triage_level);
    if (!visit_id || !Number.isInteger(level) || level < 1 || level > 5) {
      return res.status(400).json({ error: 'visit_id and triage_level (integer 1 to 5) are required.' });
    }

    const [result] = await pool.query(
      `INSERT INTO TRIAGE_ASSESSMENT (visit_id, assessed_by, triage_level, notes)
       VALUES (?, ?, ?, ?)`,
      [Number(visit_id), req.user.person_id, level, notes || null]
    );

    return res.status(201).json({ triage_id: result.insertId });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/clinical/triage/:id - Edit an existing triage assessment in place
router.patch('/triage/:id', requireRole('Nurse', 'Doctor', 'Admin'), async (req, res, next) => {
  try {
    const triageId = Number(req.params.id);
    const { triage_level, notes } = req.body || {};
    const level = Number(triage_level);
    if (!triageId || !Number.isInteger(level) || level < 1 || level > 5) {
      return res.status(400).json({ error: 'Valid triage_level (integer 1 to 5) is required.' });
    }

    const [result] = await pool.query(
      `UPDATE TRIAGE_ASSESSMENT
       SET triage_level = ?, notes = ?, assessed_by = ?, assessed_at = CURRENT_TIMESTAMP
       WHERE triage_id = ?`,
      [level, notes || null, req.user.person_id, triageId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Triage assessment not found.' });
    }

    return res.json({ triage_id: triageId, triage_level: level, notes: notes || null });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

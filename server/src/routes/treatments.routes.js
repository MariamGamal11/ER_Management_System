const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/treatments - List treatment relationships & prescriptions
router.get('/', async (req, res, next) => {
  try {
    const [treatments] = await pool.query(
      `SELECT
          TR.visit_id,
          TR.doctor_person_id,
          DP.name AS doctor_name,
          D.specialty,
          COALESCE(PP.name, 'Unidentified Patient') AS patient_name,
          PT.patient_no,
          V.status AS visit_status,
          PR.prescription_id,
          PR.prescribed_at
       FROM TREATMENT_RELATIONSHIP AS TR
       INNER JOIN DOCTOR AS D ON TR.doctor_person_id = D.person_id
       INNER JOIN PERSON AS DP ON D.person_id = DP.person_id
       INNER JOIN ER_VISIT AS V ON TR.visit_id = V.visit_id
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS PP ON PT.person_id = PP.person_id
       LEFT JOIN PRESCRIPTION AS PR
         ON TR.visit_id = PR.visit_id AND TR.doctor_person_id = PR.doctor_person_id
       ORDER BY TR.visit_id DESC, DP.name`
    );

    const [items] = await pool.query(
      `SELECT
          PM.prescription_id,
          PM.med_id,
          M.name AS medication_name,
          M.form,
          PM.instructions
       FROM PRESCRIPTION_MEDICATION AS PM
       INNER JOIN MEDICATION AS M ON PM.med_id = M.med_id
       ORDER BY PM.prescription_id, M.name`
    );

    const itemMap = {};
    for (const item of items) {
      if (!itemMap[item.prescription_id]) itemMap[item.prescription_id] = [];
      itemMap[item.prescription_id].push(item);
    }

    const result = treatments.map((t) => ({
      ...t,
      medications: t.prescription_id ? itemMap[t.prescription_id] || [] : [],
    }));

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// GET /api/treatments/medications - Medication catalog
router.get('/medications', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT med_id, name, form FROM MEDICATION ORDER BY name');
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// POST /api/treatments - Doctor records treatment relationship on a visit
router.post('/', requireRole('Doctor'), async (req, res, next) => {
  try {
    const { visit_id } = req.body || {};
    if (!visit_id) {
      return res.status(400).json({ error: 'visit_id is required.' });
    }

    await pool.query(
      `INSERT INTO TREATMENT_RELATIONSHIP (visit_id, doctor_person_id) VALUES (?, ?)`,
      [Number(visit_id), req.user.person_id]
    );

    return res.status(201).json({
      visit_id: Number(visit_id),
      doctor_person_id: req.user.person_id,
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'You are already recorded as a treating doctor for this visit.',
      });
    }
    return next(err);
  }
});

// POST /api/treatments/prescriptions - Doctor issues at most 1 prescription per visit with >= 1 medication
router.post('/prescriptions', requireRole('Doctor'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { visit_id, medications } = req.body || {};
    if (!visit_id || !Array.isArray(medications) || medications.length === 0) {
      return res.status(400).json({
        error: 'visit_id and at least one medication with instructions are required.',
      });
    }

    for (const item of medications) {
      if (!item.med_id || !item.instructions || !item.instructions.trim()) {
        return res.status(400).json({
          error: 'Each medication item must include med_id and instructions.',
        });
      }
    }

    await conn.beginTransaction();

    // Ensure treatment relationship exists first (auto-create if doctor hasn't added it yet)
    await conn.query(
      `INSERT IGNORE INTO TREATMENT_RELATIONSHIP (visit_id, doctor_person_id) VALUES (?, ?)`,
      [Number(visit_id), req.user.person_id]
    );

    // Check unique composite constraint (at most one prescription per doctor per visit)
    const [existing] = await conn.query(
      'SELECT prescription_id FROM PRESCRIPTION WHERE visit_id = ? AND doctor_person_id = ?',
      [Number(visit_id), req.user.person_id]
    );
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        error: 'Each doctor can issue at most one prescription per ER visit.',
      });
    }

    const [pRes] = await conn.query(
      `INSERT INTO PRESCRIPTION (visit_id, doctor_person_id) VALUES (?, ?)`,
      [Number(visit_id), req.user.person_id]
    );
    const prescriptionId = pRes.insertId;

    for (const item of medications) {
      await conn.query(
        `INSERT INTO PRESCRIPTION_MEDICATION (prescription_id, med_id, instructions)
         VALUES (?, ?, ?)`,
        [prescriptionId, Number(item.med_id), item.instructions.trim()]
      );
    }

    await conn.commit();
    return res.status(201).json({ prescription_id: prescriptionId });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// PATCH /api/treatments/prescriptions/:id - Doctor edits medications on their OWN prescription
router.patch('/prescriptions/:id', requireRole('Doctor'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const prescriptionId = Number(req.params.id);
    const { medications } = req.body || {};

    if (!Array.isArray(medications) || medications.length === 0) {
      return res.status(400).json({ error: 'At least one medication with instructions is required.' });
    }
    for (const item of medications) {
      if (!item.med_id || !item.instructions || !item.instructions.trim()) {
        return res.status(400).json({ error: 'Each medication item must include med_id and instructions.' });
      }
    }

    await conn.beginTransaction();

    const [[rx]] = await conn.query(
      'SELECT prescription_id, doctor_person_id FROM PRESCRIPTION WHERE prescription_id = ?',
      [prescriptionId]
    );
    if (!rx) {
      await conn.rollback();
      return res.status(404).json({ error: 'Prescription not found.' });
    }
    if (rx.doctor_person_id !== req.user.person_id) {
      await conn.rollback();
      return res.status(403).json({ error: 'You can only edit prescriptions that you issued.' });
    }

    await conn.query('DELETE FROM PRESCRIPTION_MEDICATION WHERE prescription_id = ?', [prescriptionId]);
    for (const item of medications) {
      await conn.query(
        'INSERT INTO PRESCRIPTION_MEDICATION (prescription_id, med_id, instructions) VALUES (?, ?, ?)',
        [prescriptionId, Number(item.med_id), item.instructions.trim()]
      );
    }

    await conn.commit();
    return res.json({ prescription_id: prescriptionId, updated: true });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;

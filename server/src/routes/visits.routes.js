const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { syncRoomStatus } = require('../utils/bedSync');

const router = express.Router();
router.use(requireAuth);

const VALID_MODES = ['Ambulance', 'Walk-in', 'Transfer', 'Police'];

async function generateNextPatientNo(conn) {
  const year = new Date().getFullYear();
  const [[row]] = await conn.query('SELECT COUNT(*) AS cnt FROM PATIENT');
  let seq = Number(row.cnt || 0) + 1;
  while (true) {
    const candidate = `PAT-${year}-${String(seq).padStart(3, '0')}`;
    const [exists] = await conn.query('SELECT person_id FROM PATIENT WHERE patient_no = ?', [
      candidate,
    ]);
    if (exists.length === 0) return candidate;
    seq += 1;
  }
}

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

// POST /api/visits/quick-intake - 1-step New Patient (identified/unidentified) OR Returning Patient + ER Visit
router.post('/quick-intake', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      mode, // 'new' | 'unidentified' | 'returning'
      patient_id,
      patient_no,
      ssn,
      name,
      sex,
      birth_date,
      phone,
      address,
      medical_history,
      arrival_mode,
      chief_complaint,
    } = req.body || {};

    if (!arrival_mode || !VALID_MODES.includes(arrival_mode)) {
      return res.status(400).json({ error: `Valid arrival_mode required (${VALID_MODES.join(', ')}).` });
    }

    await conn.beginTransaction();

    let finalPatientId = patient_id ? Number(patient_id) : null;
    let finalPatientNo = patient_no ? String(patient_no).trim() : '';

    if (mode === 'returning') {
      if (!finalPatientId) {
        await conn.rollback();
        return res.status(400).json({ error: 'Please select a returning patient.' });
      }
      const [[existing]] = await conn.query(
        'SELECT person_id, patient_no FROM PATIENT WHERE person_id = ?',
        [finalPatientId]
      );
      if (!existing) {
        await conn.rollback();
        return res.status(404).json({ error: 'Selected patient not found.' });
      }
      finalPatientNo = existing.patient_no;
    } else {
      const isUnidentified = mode === 'unidentified';
      if (!isUnidentified && (!name || !name.trim())) {
        await conn.rollback();
        return res.status(400).json({ error: 'Full Name is required for identified patients.' });
      }
      if (sex && !['M', 'F'].includes(sex)) {
        await conn.rollback();
        return res.status(400).json({ error: "Sex must be 'M' or 'F'." });
      }

      if (!finalPatientNo) {
        finalPatientNo = await generateNextPatientNo(conn);
      }

      const [pRes] = await conn.query(
        'INSERT INTO PERSON (ssn, name, sex, birth_date) VALUES (?, ?, ?, ?)',
        [
          isUnidentified ? null : ssn ? ssn.trim() : null,
          isUnidentified ? null : name.trim(),
          sex || null,
          isUnidentified ? null : birth_date || null,
        ]
      );
      finalPatientId = pRes.insertId;

      await conn.query(
        `INSERT INTO PATIENT (person_id, patient_no, phone, address, medical_history, is_unidentified)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          finalPatientId,
          finalPatientNo,
          isUnidentified ? null : phone || null,
          isUnidentified ? null : address || null,
          medical_history || null,
          isUnidentified,
        ]
      );
    }

    const [vRes] = await conn.query(
      `INSERT INTO ER_VISIT (arrival_mode, chief_complaint, status, patient_id)
       VALUES (?, ?, 'Active', ?)`,
      [arrival_mode, chief_complaint ? chief_complaint.trim() : null, finalPatientId]
    );

    await conn.commit();
    return res.status(201).json({
      visit_id: vRes.insertId,
      person_id: finalPatientId,
      patient_no: finalPatientNo,
      status: 'Active',
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// PATCH /api/visits/patients/:personId/identify - Update identity for an unidentified patient
router.patch('/patients/:personId/identify', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const personId = Number(req.params.personId);
    const { name, ssn, sex, birth_date, phone, address, medical_history } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full Name is required to identify the patient.' });
    }
    if (sex && !['M', 'F'].includes(sex)) {
      return res.status(400).json({ error: "Sex must be 'M' or 'F'." });
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE PERSON
       SET name = ?, ssn = ?, sex = COALESCE(?, sex), birth_date = ?
       WHERE person_id = ?`,
      [name.trim(), ssn ? ssn.trim() : null, sex || null, birth_date || null, personId]
    );

    await conn.query(
      `UPDATE PATIENT
       SET phone = ?, address = ?, medical_history = COALESCE(?, medical_history), is_unidentified = FALSE
       WHERE person_id = ?`,
      [phone || null, address || null, medical_history || null, personId]
    );

    await conn.commit();
    return res.json({ person_id: personId, name: name.trim(), is_unidentified: false });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// POST /api/visits/patients - Register identified or unidentified patient (auto-generates patient_no if blank)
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

    if (sex && !['M', 'F'].includes(sex)) {
      return res.status(400).json({ error: "sex must be 'M' or 'F'." });
    }
    const unid = Boolean(is_unidentified);
    if (!unid && !name) {
      return res.status(400).json({ error: 'Name is required for identified patients.' });
    }

    await conn.beginTransaction();

    const finalPatientNo = patient_no && patient_no.trim()
      ? patient_no.trim()
      : await generateNextPatientNo(conn);

    const [pRes] = await conn.query(
      'INSERT INTO PERSON (ssn, name, sex, birth_date) VALUES (?, ?, ?, ?)',
      [ssn || null, name || null, sex || null, birth_date || null]
    );
    const personId = pRes.insertId;

    await conn.query(
      `INSERT INTO PATIENT (person_id, patient_no, phone, address, medical_history, is_unidentified)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [personId, finalPatientNo, phone || null, address || null, medical_history || null, unid]
    );

    await conn.commit();
    return res.status(201).json({ person_id: personId, patient_no: finalPatientNo });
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

    if (!patient_id || !arrival_mode) {
      return res.status(400).json({ error: 'patient_id and arrival_mode are required.' });
    }
    if (!VALID_MODES.includes(arrival_mode)) {
      return res.status(400).json({ error: `Invalid arrival_mode. Allowed: ${VALID_MODES.join(', ')}` });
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

// PATCH /api/visits/:id/depart - Record visit departure, disposition, destination, and auto-release active bed
router.patch('/:id/depart', async (req, res, next) => {
  const conn = await pool.getConnection();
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

    await conn.beginTransaction();

    const [[visit]] = await conn.query(
      'SELECT visit_id, arrival_time FROM ER_VISIT WHERE visit_id = ?',
      [visitId]
    );
    if (!visit) {
      await conn.rollback();
      return res.status(404).json({ error: 'ER visit not found.' });
    }

    const depTime = departure_time ? new Date(departure_time) : new Date();
    if (Number.isNaN(depTime.getTime()) || depTime < new Date(visit.arrival_time)) {
      await conn.rollback();
      return res.status(400).json({
        error: 'departure_time cannot be earlier than arrival_time.',
      });
    }

    const finalStatus = status && validStatuses.includes(status) ? status : 'Completed';
    await conn.query(
      `UPDATE ER_VISIT
       SET departure_time = ?, disposition = ?, destination = ?, status = ?
       WHERE visit_id = ?`,
      [depTime, disposition, destination || null, finalStatus, visitId]
    );

    // Automatically close any open bed assignment for this visit and free the bed/room
    const [openAssignments] = await conn.query(
      `SELECT BA.assignment_id, BA.bed_id, BA.start_time, B.room_id
       FROM BED_ASSIGNMENT AS BA
       INNER JOIN BED AS B ON BA.bed_id = B.bed_id
       WHERE BA.visit_id = ? AND BA.end_time IS NULL`,
      [visitId]
    );

    for (const a of openAssignments) {
      const startDt = new Date(a.start_time);
      const releaseTime = depTime >= startDt ? depTime : startDt;
      await conn.query('UPDATE BED_ASSIGNMENT SET end_time = ? WHERE assignment_id = ?', [
        releaseTime,
        a.assignment_id,
      ]);
      await conn.query(
        "UPDATE BED SET service_status = 'Available' WHERE bed_id = ? AND service_status <> 'Maintenance'",
        [a.bed_id]
      );
      await syncRoomStatus(conn, a.room_id);
    }

    await conn.commit();
    return res.json({
      visit_id: visitId,
      status: finalStatus,
      disposition,
      destination: destination || null,
      released_beds: openAssignments.length,
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;

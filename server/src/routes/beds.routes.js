const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { syncRoomStatus } = require('../utils/bedSync');

const router = express.Router();
router.use(requireAuth);

// GET /api/beds - List all beds with room, department, and current active assignment
router.get('/', async (req, res, next) => {
  try {
    const [beds] = await pool.query(
      `SELECT
          B.bed_id,
          B.bed_no,
          B.service_status,
          R.room_id,
          R.room_no,
          R.type AS room_type,
          R.status AS room_status,
          DEPT.name AS department_name,
          BA.assignment_id AS active_assignment_id,
          BA.visit_id AS active_visit_id,
          BA.start_time AS active_since
       FROM BED AS B
       INNER JOIN ROOM AS R ON B.room_id = R.room_id
       INNER JOIN DEPARTMENT AS DEPT ON R.dept_id = DEPT.dept_id
       LEFT JOIN BED_ASSIGNMENT AS BA
         ON B.bed_id = BA.bed_id AND BA.end_time IS NULL
       ORDER BY DEPT.name, R.room_no, B.bed_no`
    );

    const [assignments] = await pool.query(
      `SELECT
          BA.assignment_id,
          BA.visit_id,
          BA.bed_id,
          B.bed_no,
          R.room_no,
          R.type AS room_type,
          DEPT.name AS department_name,
          RP.name AS assigned_by_name,
          COALESCE(PP.name, 'Unidentified Patient') AS patient_name,
          PT.patient_no,
          BA.start_time,
          BA.end_time
       FROM BED_ASSIGNMENT AS BA
       INNER JOIN BED AS B ON BA.bed_id = B.bed_id
       INNER JOIN ROOM AS R ON B.room_id = R.room_id
       INNER JOIN DEPARTMENT AS DEPT ON R.dept_id = DEPT.dept_id
       INNER JOIN PERSON AS RP ON BA.assigned_by = RP.person_id
       INNER JOIN ER_VISIT AS V ON BA.visit_id = V.visit_id
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS PP ON PT.person_id = PP.person_id
       ORDER BY BA.start_time DESC`
    );

    return res.json({ beds, assignments });
  } catch (err) {
    return next(err);
  }
});

// POST /api/beds/assign - ONLY RECEPTIONISTS can record bed assignments (no overlapping bed or visit)
router.post('/assign', requireRole('Receptionist'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { visit_id, bed_id, start_time, end_time } = req.body || {};
    if (!visit_id || !bed_id) {
      return res.status(400).json({ error: 'visit_id and bed_id are required.' });
    }

    const startDt = start_time ? new Date(start_time) : new Date();
    const endDt = end_time ? new Date(end_time) : null;
    if (Number.isNaN(startDt.getTime())) {
      return res.status(400).json({ error: 'Invalid start_time.' });
    }
    if (endDt && (Number.isNaN(endDt.getTime()) || endDt < startDt)) {
      return res.status(400).json({ error: 'end_time cannot be earlier than start_time.' });
    }

    await conn.beginTransaction();

    // Verify ER visit exists and is Active
    const [[visit]] = await conn.query(
      'SELECT visit_id, status FROM ER_VISIT WHERE visit_id = ?',
      [Number(visit_id)]
    );
    if (!visit) {
      await conn.rollback();
      return res.status(404).json({ error: 'ER visit not found.' });
    }
    if (visit.status !== 'Active') {
      await conn.rollback();
      return res.status(409).json({
        error: `Cannot assign a bed to a ${visit.status} ER visit. Only Active visits can be assigned beds.`,
      });
    }

    // Verify bed and its room are not in Maintenance
    const [[bed]] = await conn.query(
      `SELECT B.bed_id, B.service_status, B.room_id, R.status AS room_status
       FROM BED AS B
       INNER JOIN ROOM AS R ON B.room_id = R.room_id
       WHERE B.bed_id = ?`,
      [Number(bed_id)]
    );
    if (!bed) {
      await conn.rollback();
      return res.status(404).json({ error: 'Bed not found.' });
    }
    if (bed.room_status === 'Maintenance') {
      await conn.rollback();
      return res.status(409).json({ error: 'Cannot assign a bed in a room that is currently under Maintenance.' });
    }
    if (bed.service_status === 'Maintenance') {
      await conn.rollback();
      return res.status(409).json({ error: 'Cannot assign a bed that is currently under Maintenance.' });
    }

    // Overlap check for same bed: existing.start < new.end AND (existing.end IS NULL OR existing.end > new.start)
    const [bedOverlap] = await conn.query(
      `SELECT assignment_id FROM BED_ASSIGNMENT
       WHERE bed_id = ?
         AND (? IS NULL OR start_time < ?)
         AND (end_time IS NULL OR end_time > ?)`,
      [Number(bed_id), endDt, endDt, startDt]
    );
    if (bedOverlap.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        error: 'Bed conflict: this bed already has an overlapping assignment during that time.',
      });
    }

    // Overlap check for same visit
    const [visitOverlap] = await conn.query(
      `SELECT assignment_id FROM BED_ASSIGNMENT
       WHERE visit_id = ?
         AND (? IS NULL OR start_time < ?)
         AND (end_time IS NULL OR end_time > ?)`,
      [Number(visit_id), endDt, endDt, startDt]
    );
    if (visitOverlap.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        error: 'Visit conflict: this ER visit already has an overlapping bed assignment. Release the current bed first.',
      });
    }

    const [result] = await conn.query(
      `INSERT INTO BED_ASSIGNMENT (visit_id, assigned_by, start_time, end_time, bed_id)
       VALUES (?, ?, ?, ?, ?)`,
      [Number(visit_id), req.user.person_id, startDt, endDt, Number(bed_id)]
    );

    if (!endDt) {
      await conn.query("UPDATE BED SET service_status = 'Occupied' WHERE bed_id = ?", [
        Number(bed_id),
      ]);
      await syncRoomStatus(conn, bed.room_id);
    }

    await conn.commit();
    return res.status(201).json({ assignment_id: result.insertId });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// PATCH /api/beds/assignments/:id/release - Close an active bed assignment (Receptionist only)
router.patch('/assignments/:id/release', requireRole('Receptionist'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const assignmentId = Number(req.params.id);
    const endDt = req.body && req.body.end_time ? new Date(req.body.end_time) : new Date();

    await conn.beginTransaction();
    const [[row]] = await conn.query(
      `SELECT BA.assignment_id, BA.bed_id, BA.start_time, BA.end_time, B.room_id
       FROM BED_ASSIGNMENT AS BA
       INNER JOIN BED AS B ON BA.bed_id = B.bed_id
       WHERE BA.assignment_id = ?`,
      [assignmentId]
    );
    if (!row) {
      await conn.rollback();
      return res.status(404).json({ error: 'Bed assignment not found.' });
    }
    if (row.end_time) {
      await conn.rollback();
      return res.status(409).json({ error: 'Bed assignment is already closed.' });
    }
    if (Number.isNaN(endDt.getTime()) || endDt < new Date(row.start_time)) {
      await conn.rollback();
      return res.status(400).json({ error: 'end_time cannot be earlier than start_time.' });
    }

    await conn.query('UPDATE BED_ASSIGNMENT SET end_time = ? WHERE assignment_id = ?', [
      endDt,
      assignmentId,
    ]);
    await conn.query(
      "UPDATE BED SET service_status = 'Available' WHERE bed_id = ? AND service_status <> 'Maintenance'",
      [row.bed_id]
    );
    await syncRoomStatus(conn, row.room_id);

    await conn.commit();
    return res.json({ assignment_id: assignmentId, end_time: endDt });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;

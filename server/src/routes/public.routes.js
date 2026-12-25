const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// GET /api/public/summary - Live ER snapshot for Home page
router.get('/summary', async (req, res, next) => {
  try {
    const [[depts]] = await pool.query('SELECT COUNT(*) AS count FROM DEPARTMENT');
    const [[docs]] = await pool.query('SELECT COUNT(*) AS count FROM DOCTOR');
    const [[availBeds]] = await pool.query(
      "SELECT COUNT(*) AS count FROM BED WHERE service_status = 'Available'"
    );
    const [[totalBeds]] = await pool.query('SELECT COUNT(*) AS count FROM BED');
    const [[activeVisits]] = await pool.query(
      "SELECT COUNT(*) AS count FROM ER_VISIT WHERE status = 'Active'"
    );

    return res.json({
      departments: depts.count,
      doctors: docs.count,
      available_beds: availBeds.count,
      total_beds: totalBeds.count,
      active_visits: activeVisits.count,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/departments - Departments with manager, locations, and room/bed counts
router.get('/departments', async (req, res, next) => {
  try {
    const [departments] = await pool.query(
      `SELECT
          DEPT.dept_id,
          DEPT.code,
          DEPT.name,
          DEPT.manager_start_date,
          P.name AS manager_name,
          D.specialty AS manager_specialty,
          COUNT(DISTINCT R.room_id) AS room_count,
          COUNT(DISTINCT B.bed_id) AS total_beds,
          SUM(CASE WHEN B.service_status = 'Available' THEN 1 ELSE 0 END) AS available_beds
       FROM DEPARTMENT AS DEPT
       LEFT JOIN DOCTOR AS D ON DEPT.manager_person_id = D.person_id
       LEFT JOIN PERSON AS P ON D.person_id = P.person_id
       LEFT JOIN ROOM AS R ON DEPT.dept_id = R.dept_id
       LEFT JOIN BED AS B ON R.room_id = B.room_id
       GROUP BY DEPT.dept_id, DEPT.code, DEPT.name, DEPT.manager_start_date, P.name, D.specialty
       ORDER BY DEPT.dept_id`
    );

    const [locations] = await pool.query(
      'SELECT dept_id, location FROM DEPARTMENT_LOCATION ORDER BY dept_id, location'
    );

    const locMap = {};
    for (const row of locations) {
      if (!locMap[row.dept_id]) locMap[row.dept_id] = [];
      locMap[row.dept_id].push(row.location);
    }

    const result = departments.map((d) => ({
      ...d,
      available_beds: Number(d.available_beds || 0),
      locations: locMap[d.dept_id] || [],
    }));

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/rooms - Public room & bed availability filterable by type, status, dept_id
router.get('/rooms', async (req, res, next) => {
  try {
    const { type, status, dept_id } = req.query;
    const conditions = [];
    const params = [];

    if (type) {
      conditions.push('R.type = ?');
      params.push(type);
    }
    if (status) {
      conditions.push('R.status = ?');
      params.push(status);
    }
    if (dept_id) {
      conditions.push('R.dept_id = ?');
      params.push(Number(dept_id));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rooms] = await pool.query(
      `SELECT
          R.room_id,
          R.room_no,
          R.location,
          R.type,
          R.status,
          DEPT.dept_id,
          DEPT.name AS department_name,
          COUNT(B.bed_id) AS total_beds,
          SUM(CASE WHEN B.service_status = 'Available' THEN 1 ELSE 0 END) AS available_beds
       FROM ROOM AS R
       INNER JOIN DEPARTMENT AS DEPT ON R.dept_id = DEPT.dept_id
       LEFT JOIN BED AS B ON R.room_id = B.room_id
       ${whereClause}
       GROUP BY R.room_id, R.room_no, R.location, R.type, R.status, DEPT.dept_id, DEPT.name
       ORDER BY DEPT.name, R.room_no`,
      params
    );

    return res.json(rooms.map((r) => ({ ...r, available_beds: Number(r.available_beds || 0) })));
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/doctors - Searchable/filterable doctor directory
router.get('/doctors', async (req, res, next) => {
  try {
    const { specialty, dept_id, search } = req.query;
    const conditions = [];
    const params = [];

    if (specialty) {
      conditions.push('D.specialty = ?');
      params.push(specialty);
    }
    if (dept_id) {
      conditions.push('D.dept_id = ?');
      params.push(Number(dept_id));
    }
    if (search) {
      conditions.push('(P.name LIKE ? OR D.specialty LIKE ? OR DEPT.name LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [doctors] = await pool.query(
      `SELECT
          D.person_id,
          D.doctor_id,
          P.name,
          P.sex,
          D.specialty,
          D.degree,
          DEPT.dept_id,
          DEPT.code AS department_code,
          DEPT.name AS department_name,
          CASE WHEN DEPT.manager_person_id = D.person_id THEN TRUE ELSE FALSE END AS is_manager
       FROM DOCTOR AS D
       INNER JOIN PERSON AS P ON D.person_id = P.person_id
       INNER JOIN DEPARTMENT AS DEPT ON D.dept_id = DEPT.dept_id
       ${whereClause}
       ORDER BY P.name`,
      params
    );

    const [locations] = await pool.query('SELECT dept_id, location FROM DEPARTMENT_LOCATION');
    const locMap = {};
    for (const row of locations) {
      if (!locMap[row.dept_id]) locMap[row.dept_id] = [];
      locMap[row.dept_id].push(row.location);
    }

    return res.json(
      doctors.map((d) => ({
        ...d,
        is_manager: Boolean(d.is_manager),
        locations: locMap[d.dept_id] || [],
      }))
    );
  } catch (err) {
    return next(err);
  }
});

// POST /api/public/tickets - Guest / family member opens a contact ticket + initial message
router.post('/tickets', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { name, patient_id, phone, email, request_type, subject, message_text } = req.body || {};
    if (!name || !request_type || !subject || !message_text) {
      return res.status(400).json({
        error: 'Name, request type, subject, and message are required.',
      });
    }

    const validTypes = ['Inquiry', 'Complaint', 'Feedback', 'Support'];
    if (!validTypes.includes(request_type)) {
      return res.status(400).json({ error: `Invalid request_type. Allowed: ${validTypes.join(', ')}` });
    }

    const cleanPatientRef = patient_id && String(patient_id).trim() ? String(patient_id).trim() : '';
    const finalSubject = cleanPatientRef
      ? `[Patient: ${cleanPatientRef}] ${subject.trim()}`.slice(0, 200)
      : subject.trim();
    const finalMessage = cleanPatientRef
      ? `Patient ID: ${cleanPatientRef}\n${message_text.trim()}`
      : message_text.trim();

    await conn.beginTransaction();

    const [reqResult] = await conn.query(
      `INSERT INTO CONTACT_REQUEST (name, phone, email, request_type, subject, status, receptionist_id)
       VALUES (?, ?, ?, ?, ?, 'Open', NULL)`,
      [name.trim(), phone || null, email || null, request_type, finalSubject]
    );

    const requestId = reqResult.insertId;
    await conn.query(
      `INSERT INTO CONTACT_MESSAGE (request_id, sender_receptionist_id, message_text)
       VALUES (?, NULL, ?)`,
      [requestId, finalMessage]
    );

    await conn.commit();
    return res.status(201).json({
      request_id: requestId,
      status: 'Open',
      message: 'Your support ticket has been submitted.',
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// GET /api/public/tickets/track?request_id=1&email=heba@example.com
router.get('/tickets/track', async (req, res, next) => {
  try {
    const { request_id, email } = req.query;
    if (!request_id || !email) {
      return res.status(400).json({ error: 'Ticket ID and email are required to track a ticket.' });
    }

    const [tickets] = await pool.query(
      `SELECT
          CR.request_id,
          CR.name,
          CR.email,
          CR.request_type,
          CR.subject,
          CR.submitted_at,
          CR.status,
          P.name AS receptionist_name
       FROM CONTACT_REQUEST AS CR
       LEFT JOIN PERSON AS P ON CR.receptionist_id = P.person_id
       WHERE CR.request_id = ? AND LOWER(CR.email) = LOWER(?)`,
      [Number(request_id), email.trim()]
    );

    if (tickets.length === 0) {
      return res.status(404).json({ error: 'No ticket found matching that ID and email.' });
    }

    const [messages] = await pool.query(
      `SELECT
          CM.message_id,
          CM.sender_receptionist_id,
          COALESCE(P.name, 'Guest') AS sender_name,
          CM.message_text,
          CM.sent_at
       FROM CONTACT_MESSAGE AS CM
       LEFT JOIN PERSON AS P ON CM.sender_receptionist_id = P.person_id
       WHERE CM.request_id = ?
       ORDER BY CM.sent_at ASC`,
      [Number(request_id)]
    );

    return res.json({ ticket: tickets[0], messages });
  } catch (err) {
    return next(err);
  }
});

// POST /api/public/tickets/:id/messages - Guest follow-up reply
router.post('/tickets/:id/messages', async (req, res, next) => {
  try {
    const requestId = Number(req.params.id);
    const { email, message_text } = req.body || {};
    if (!email || !message_text) {
      return res.status(400).json({ error: 'Email and message text are required.' });
    }

    const [tickets] = await pool.query(
      'SELECT request_id FROM CONTACT_REQUEST WHERE request_id = ? AND LOWER(email) = LOWER(?)',
      [requestId, email.trim()]
    );
    if (tickets.length === 0) {
      return res.status(404).json({ error: 'Ticket not found for this email.' });
    }

    const [result] = await pool.query(
      `INSERT INTO CONTACT_MESSAGE (request_id, sender_receptionist_id, message_text)
       VALUES (?, NULL, ?)`,
      [requestId, message_text.trim()]
    );

    return res.status(201).json({ message_id: result.insertId, message: 'Reply added.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

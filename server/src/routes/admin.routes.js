const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/admin/overview - Staff directory, departments, and doctors for admin management
router.get('/overview', requireRole('Admin'), async (req, res, next) => {
  try {
    const [staff] = await pool.query(
      `SELECT
          E.person_id,
          E.employee_id,
          P.name,
          P.ssn,
          E.job_title,
          E.salary,
          UA.username,
          CASE
            WHEN D.person_id IS NOT NULL THEN 'Doctor'
            WHEN N.person_id IS NOT NULL THEN 'Nurse'
            WHEN R.person_id IS NOT NULL THEN 'Receptionist'
            ELSE 'Admin'
          END AS role
       FROM EMPLOYEE AS E
       INNER JOIN PERSON AS P ON E.person_id = P.person_id
       LEFT JOIN USER_ACCOUNT AS UA ON E.person_id = UA.employee_person_id
       LEFT JOIN DOCTOR AS D ON E.person_id = D.person_id
       LEFT JOIN NURSE AS N ON E.person_id = N.person_id
       LEFT JOIN RECEPTIONIST AS R ON E.person_id = R.person_id
       ORDER BY E.employee_id`
    );

    const [departments] = await pool.query(
      `SELECT
          DEPT.dept_id,
          DEPT.code,
          DEPT.name,
          DEPT.manager_person_id,
          DEPT.manager_start_date,
          P.name AS manager_name
       FROM DEPARTMENT AS DEPT
       LEFT JOIN PERSON AS P ON DEPT.manager_person_id = P.person_id
       ORDER BY DEPT.dept_id`
    );

    const [doctors] = await pool.query(
      `SELECT D.person_id, D.doctor_id, P.name, D.dept_id, DEPT.name AS department_name
       FROM DOCTOR AS D
       INNER JOIN PERSON AS P ON D.person_id = P.person_id
       INNER JOIN DEPARTMENT AS DEPT ON D.dept_id = DEPT.dept_id
       ORDER BY P.name`
    );

    return res.json({ staff, departments, doctors });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/departments/:id/manager - Enforces that manager must be a doctor in THAT department
router.patch('/departments/:id/manager', requireRole('Admin'), async (req, res, next) => {
  try {
    const deptId = Number(req.params.id);
    const { manager_person_id, manager_start_date } = req.body || {};

    if (!manager_person_id) {
      return res.status(400).json({ error: 'manager_person_id is required.' });
    }

    const [[doctor]] = await pool.query(
      'SELECT person_id, dept_id FROM DOCTOR WHERE person_id = ?',
      [Number(manager_person_id)]
    );
    if (!doctor) {
      return res.status(400).json({ error: 'Selected person is not a registered Doctor.' });
    }
    if (doctor.dept_id !== deptId) {
      return res.status(400).json({
        error: 'Business rule violation: a department manager must be a doctor who works in that same department.',
      });
    }

    const startDate = manager_start_date || new Date().toISOString().slice(0, 10);
    await pool.query(
      'UPDATE DEPARTMENT SET manager_person_id = ?, manager_start_date = ? WHERE dept_id = ?',
      [Number(manager_person_id), startDate, deptId]
    );

    return res.json({ dept_id: deptId, manager_person_id: Number(manager_person_id), manager_start_date: startDate });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/staff - Admin adds a new Doctor, Nurse, Receptionist, or Admin in one transaction
router.post('/staff', requireRole('Admin'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      role,
      name,
      ssn,
      sex,
      birth_date,
      employee_id,
      job_title,
      salary,
      username,
      password,
      doctor_id,
      specialty,
      degree,
      dept_id,
    } = req.body || {};

    const validRoles = ['Doctor', 'Nurse', 'Receptionist', 'Admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: `Invalid role. Allowed: ${validRoles.join(', ')}` });
    }
    if (!name || !employee_id || !job_title || !username || !password) {
      return res.status(400).json({
        error: 'Name, Employee ID, Job Title, Username, and Password are required.',
      });
    }
    if (sex && !['M', 'F'].includes(sex)) {
      return res.status(400).json({ error: "Sex must be 'M' or 'F'." });
    }
    if (salary !== undefined && salary !== '' && Number(salary) < 0) {
      return res.status(400).json({ error: 'Salary cannot be negative.' });
    }
    if (role === 'Doctor' && (!doctor_id || !specialty || !dept_id)) {
      return res.status(400).json({
        error: 'Doctor ID, Specialty, and Department are required when adding a Doctor.',
      });
    }

    await conn.beginTransaction();

    // 1. PERSON
    const [pRes] = await conn.query(
      'INSERT INTO PERSON (ssn, name, sex, birth_date) VALUES (?, ?, ?, ?)',
      [ssn ? ssn.trim() : null, name.trim(), sex || null, birth_date || null]
    );
    const personId = pRes.insertId;

    // 2. EMPLOYEE
    await conn.query(
      'INSERT INTO EMPLOYEE (person_id, employee_id, job_title, salary) VALUES (?, ?, ?, ?)',
      [personId, employee_id.trim(), job_title.trim(), salary !== '' && salary !== undefined ? Number(salary) : null]
    );

    // 3. Disjoint Staff Subtype
    if (role === 'Doctor') {
      await conn.query(
        'INSERT INTO DOCTOR (person_id, doctor_id, specialty, degree, dept_id) VALUES (?, ?, ?, ?, ?)',
        [personId, doctor_id.trim(), specialty.trim(), degree ? degree.trim() : null, Number(dept_id)]
      );
    } else if (role === 'Nurse') {
      await conn.query('INSERT INTO NURSE (person_id) VALUES (?)', [personId]);
    } else if (role === 'Receptionist') {
      await conn.query('INSERT INTO RECEPTIONIST (person_id) VALUES (?)', [personId]);
    }

    // 4. USER_ACCOUNT (managed by the logged-in Admin)
    await conn.query(
      'INSERT INTO USER_ACCOUNT (employee_person_id, username, password_hash, admin_user_id) VALUES (?, ?, ?, ?)',
      [personId, username.trim(), password, req.user.user_id]
    );

    await conn.commit();
    return res.status(201).json({
      person_id: personId,
      role,
      name: name.trim(),
      username: username.trim(),
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// PATCH /api/admin/staff/:personId - Admin updates employee job_title and/or salary
router.patch('/staff/:personId', requireRole('Admin'), async (req, res, next) => {
  try {
    const personId = Number(req.params.personId);
    const { job_title, salary } = req.body || {};
    if (!job_title || !job_title.trim()) {
      return res.status(400).json({ error: 'Job Title is required.' });
    }
    if (salary !== undefined && salary !== '' && Number(salary) < 0) {
      return res.status(400).json({ error: 'Salary cannot be negative.' });
    }

    const [result] = await pool.query(
      'UPDATE EMPLOYEE SET job_title = ?, salary = ? WHERE person_id = ?',
      [job_title.trim(), salary !== '' && salary !== undefined ? Number(salary) : null, personId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Employee not found.' });
    }
    return res.json({ person_id: personId, job_title: job_title.trim(), salary });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/staff/:personId - Delete a staff member (protected by ON DELETE RESTRICT if clinical history exists)
router.delete('/staff/:personId', requireRole('Admin'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const personId = Number(req.params.personId);
    if (!personId) {
      return res.status(400).json({ error: 'Invalid person_id.' });
    }
    if (personId === req.user.person_id) {
      return res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    }

    await conn.beginTransaction();

    // Deleting EMPLOYEE cascades to DOCTOR/NURSE/RECEPTIONIST/USER_ACCOUNT and sets NULL on optional links.
    // If the employee has clinical/audit history (vitals, triage, treatments, bed assignments),
    // MySQL ON DELETE RESTRICT blocks it automatically.
    const [delRes] = await conn.query('DELETE FROM EMPLOYEE WHERE person_id = ?', [personId]);
    if (delRes.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Staff member not found.' });
    }

    // Only delete the PERSON row if this person is not also registered as a PATIENT
    const [patientRows] = await conn.query('SELECT person_id FROM PATIENT WHERE person_id = ?', [
      personId,
    ]);
    if (patientRows.length === 0) {
      await conn.query('DELETE FROM PERSON WHERE person_id = ?', [personId]);
    }

    await conn.commit();
    return res.json({ deleted_person_id: personId, message: 'Staff member deleted.' });
  } catch (err) {
    await conn.rollback();
    if (err && err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        error:
          'Cannot delete this staff member because they have existing clinical, triage, treatment, or bed-assignment records (protected by ON DELETE RESTRICT).',
      });
    }
    return next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;

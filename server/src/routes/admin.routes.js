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

module.exports = router;

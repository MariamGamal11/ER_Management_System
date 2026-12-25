const express = require('express');
const pool = require('../config/db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const [rows] = await pool.query(
      `SELECT
          UA.user_id,
          UA.employee_person_id AS person_id,
          UA.username,
          UA.password_hash,
          UA.admin_user_id,
          P.name,
          E.employee_id,
          E.job_title,
          CASE
            WHEN D.person_id IS NOT NULL THEN 'Doctor'
            WHEN N.person_id IS NOT NULL THEN 'Nurse'
            WHEN R.person_id IS NOT NULL THEN 'Receptionist'
            ELSE 'Admin'
          END AS role
       FROM USER_ACCOUNT AS UA
       INNER JOIN EMPLOYEE AS E ON UA.employee_person_id = E.person_id
       INNER JOIN PERSON AS P ON E.person_id = P.person_id
       LEFT JOIN DOCTOR AS D ON E.person_id = D.person_id
       LEFT JOIN NURSE AS N ON E.person_id = N.person_id
       LEFT JOIN RECEPTIONIST AS R ON E.person_id = R.person_id
       WHERE UA.username = ?`,
      [username.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const account = rows[0];
    const isSeededDemo = account.password_hash.startsWith('sha256_demo_');
    const validPassword =
      password === account.password_hash || (isSeededDemo && password === 'demo123');

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const user = {
      user_id: account.user_id,
      person_id: account.person_id,
      username: account.username,
      name: account.name,
      employee_id: account.employee_id,
      job_title: account.job_title,
      role: account.role,
    };

    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;

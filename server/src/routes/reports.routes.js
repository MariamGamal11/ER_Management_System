const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/reports - Executes 6 SQL analytical reports (Checklist Item 5)
router.get('/', async (req, res, next) => {
  try {
    // Report 1: Active ER visits with latest triage level & active bed
    const [activeVisits] = await pool.query(
      `SELECT
          V.visit_id,
          PT.patient_no,
          COALESCE(P.name, 'Unidentified Patient') AS patient_name,
          V.arrival_time,
          V.arrival_mode,
          V.chief_complaint,
          (SELECT TA.triage_level
             FROM TRIAGE_ASSESSMENT AS TA
             WHERE TA.visit_id = V.visit_id
             ORDER BY TA.assessed_at DESC
             LIMIT 1) AS triage_level,
          R.room_no,
          B.bed_no
       FROM ER_VISIT AS V
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS P ON PT.person_id = P.person_id
       LEFT JOIN BED_ASSIGNMENT AS BA ON V.visit_id = BA.visit_id AND BA.end_time IS NULL
       LEFT JOIN BED AS B ON BA.bed_id = B.bed_id
       LEFT JOIN ROOM AS R ON B.room_id = R.room_id
       WHERE V.status = 'Active'
       ORDER BY triage_level ASC, V.arrival_time ASC`
    );

    // Report 2: Department activity & doctor salary statistics (GROUP BY)
    const [departmentActivity] = await pool.query(
      `SELECT
          DEPT.code,
          DEPT.name AS department_name,
          MP.name AS manager_name,
          COUNT(DISTINCT D.person_id) AS doctor_count,
          ROUND(AVG(E.salary), 2) AS avg_doctor_salary,
          COUNT(DISTINCT R.room_id) AS room_count
       FROM DEPARTMENT AS DEPT
       LEFT JOIN PERSON AS MP ON DEPT.manager_person_id = MP.person_id
       LEFT JOIN DOCTOR AS D ON DEPT.dept_id = D.dept_id
       LEFT JOIN EMPLOYEE AS E ON D.person_id = E.person_id
       LEFT JOIN ROOM AS R ON DEPT.dept_id = R.dept_id
       GROUP BY DEPT.dept_id, DEPT.code, DEPT.name, MP.name
       ORDER BY doctor_count DESC`
    );

    // Report 3: Bed utilization by room type (GROUP BY)
    const [bedUtilization] = await pool.query(
      `SELECT
          R.type AS room_type,
          COUNT(B.bed_id) AS total_beds,
          SUM(CASE WHEN B.service_status = 'Available' THEN 1 ELSE 0 END) AS available_beds,
          SUM(CASE WHEN B.service_status = 'Occupied' THEN 1 ELSE 0 END) AS occupied_beds,
          SUM(CASE WHEN B.service_status = 'Maintenance' THEN 1 ELSE 0 END) AS maintenance_beds
       FROM ROOM AS R
       LEFT JOIN BED AS B ON R.room_id = B.room_id
       GROUP BY R.type
       ORDER BY total_beds DESC`
    );

    // Report 4: Unpaid ER visits (NOT EXISTS correlated subquery)
    const [unpaidVisits] = await pool.query(
      `SELECT
          V.visit_id,
          PT.patient_no,
          COALESCE(P.name, 'Unidentified Patient') AS patient_name,
          V.arrival_time,
          V.status,
          V.chief_complaint
       FROM ER_VISIT AS V
       INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
       INNER JOIN PERSON AS P ON PT.person_id = P.person_id
       WHERE NOT EXISTS (
          SELECT 1 FROM PAYMENT AS PAY
          WHERE PAY.visit_id = V.visit_id AND PAY.status = 'Paid'
       )
       ORDER BY V.arrival_time DESC`
    );

    // Report 5: Payment & refund summary by method and status (GROUP BY)
    const [paymentSummary] = await pool.query(
      `SELECT
          method,
          status,
          COUNT(*) AS transaction_count,
          SUM(amount) AS total_billed,
          COALESCE(SUM(refund_amount), 0) AS total_refunded,
          SUM(amount) - COALESCE(SUM(refund_amount), 0) AS net_collected
       FROM PAYMENT
       GROUP BY method, status
       ORDER BY method, status`
    );

    // Report 6: Prescription & medication usage (Multi-table JOIN + GROUP BY)
    const [medicationUsage] = await pool.query(
      `SELECT
          M.name AS medication_name,
          M.form,
          COUNT(PM.prescription_id) AS times_prescribed,
          COUNT(DISTINCT PR.doctor_person_id) AS prescribing_doctors
       FROM MEDICATION AS M
       LEFT JOIN PRESCRIPTION_MEDICATION AS PM ON M.med_id = PM.med_id
       LEFT JOIN PRESCRIPTION AS PR ON PM.prescription_id = PR.prescription_id
       GROUP BY M.med_id, M.name, M.form
       ORDER BY times_prescribed DESC, M.name ASC`
    );

    return res.json({
      activeVisits,
      departmentActivity,
      bedUtilization,
      unpaidVisits,
      paymentSummary,
      medicationUsage,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

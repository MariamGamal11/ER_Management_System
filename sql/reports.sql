USE emergency_management_system;

-- ----------------------------------------------------------------------------
-- Query 1: Active ER Visits with Patient Details
-- Concepts: INNER JOIN, WHERE filtering, ORDER BY (Lecture 2 & Lab 5/6)
-- ----------------------------------------------------------------------------
SELECT
    V.visit_id,
    PT.patient_no,
    P.name AS patient_name,
    V.arrival_mode,
    V.chief_complaint,
    V.arrival_time
FROM ER_VISIT AS V
INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
INNER JOIN PERSON AS P ON PT.person_id = P.person_id
WHERE V.status = 'Active'
ORDER BY V.arrival_time DESC;

-- ----------------------------------------------------------------------------
-- Query 2: Department Activity — Number of Doctors & Average Salary
-- Concepts: Multi-table INNER JOIN, GROUP BY, HAVING, COUNT, AVG (Lecture 3)
-- ----------------------------------------------------------------------------
SELECT
    DEPT.name AS department_name,
    COUNT(*) AS num_doctors,
    AVG(E.salary) AS avg_salary
FROM DEPARTMENT AS DEPT
INNER JOIN DOCTOR AS D ON DEPT.dept_id = D.dept_id
INNER JOIN EMPLOYEE AS E ON D.person_id = E.person_id
GROUP BY DEPT.name
HAVING AVG(E.salary) > 20000
ORDER BY avg_salary DESC;

-- ----------------------------------------------------------------------------
-- Query 3: Room & Bed Allocation — Currently Occupied Beds
-- Concepts: Multi-table INNER JOIN, IS NULL check, ORDER BY (Lecture 2 & Lab 6)
-- ----------------------------------------------------------------------------
SELECT
    R.room_no,
    R.type AS room_type,
    B.bed_no,
    BA.visit_id,
    P.name AS assigned_by,
    BA.start_time
FROM BED_ASSIGNMENT AS BA
INNER JOIN BED AS B ON BA.bed_id = B.bed_id
INNER JOIN ROOM AS R ON B.room_id = R.room_id
INNER JOIN PERSON AS P ON BA.assigned_by = P.person_id
WHERE BA.end_time IS NULL
ORDER BY R.room_no;

-- ----------------------------------------------------------------------------
-- Query 4: Billing Summary — Total Revenue by Payment Method
-- Concepts: GROUP BY, COUNT, SUM, ORDER BY (Lecture 3 & Lab 5)
-- ----------------------------------------------------------------------------
SELECT
    method,
    COUNT(*) AS num_payments,
    SUM(amount) AS total_amount
FROM PAYMENT
GROUP BY method
ORDER BY total_amount DESC;

-- ----------------------------------------------------------------------------
-- Query 5: Unpaid ER Visits (Visits Without Any Payment Record)
-- Concepts: Correlated Subquery with NOT EXISTS (Lecture 4 & Lab 6)
-- ----------------------------------------------------------------------------
SELECT
    V.visit_id,
    PT.patient_no,
    V.arrival_time,
    V.status,
    V.chief_complaint
FROM ER_VISIT AS V
INNER JOIN PATIENT AS PT ON V.patient_id = PT.person_id
WHERE NOT EXISTS (
    SELECT *
    FROM PAYMENT AS PAY
    WHERE PAY.visit_id = V.visit_id
)
ORDER BY V.visit_id;

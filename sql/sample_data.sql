USE emergency_management_system;

-- 1. PERSON
INSERT INTO PERSON (person_id, ssn, name, sex, birth_date) VALUES
(1,  '28003150100001', 'Dr. Ahmed Hassan',   'M', '1980-03-15'),
(2,  '28507220100002', 'Dr. Sara El-Sayed',  'F', '1985-07-22'),
(3,  '28211090100003', 'Dr. Khaled Mansour', 'M', '1982-11-09'),
(4,  '29308190100004', 'Mona Mahmoud',       'F', '1993-08-19'),
(5,  '29511040100005', 'Omar Khaled',        'M', '1995-11-04'),
(6,  '29102280100006', 'Nadia Tarek',        'F', '1991-02-28'),
(7,  '29405120100007', 'Rana Mostafa',       'F', '1994-05-12'),
(8,  '28809100100008', 'Youssef Ibrahim',    'M', '1988-09-10'),
(9,  '29904150100009', 'Karim Adel',         'M', '1999-04-15'),
(10, '30106200100010', 'Salma Sherif',       'F', '2001-06-20'),
(11, NULL,             NULL,                 'M', NULL),
(12, '27512030100012', 'Hossam El-Din Ali',  'M', '1975-12-03');

-- 2. EMPLOYEE (Persons 1-8)
INSERT INTO EMPLOYEE (person_id, employee_id, job_title, salary) VALUES
(1, 'EMP-1001', 'Senior Emergency Physician', 26000.00),
(2, 'EMP-1002', 'Cardiology Specialist',      24000.00),
(3, 'EMP-1003', 'Emergency Trauma Surgeon',   25000.00),
(4, 'EMP-1004', 'ER Charge Nurse',            12500.00),
(5, 'EMP-1005', 'Front Desk Receptionist',     8500.00),
(6, 'EMP-1006', 'ER Receptionist',             8200.00),
(7, 'EMP-1007', 'Triage Nurse',               11500.00),
(8, 'EMP-1008', 'System Administrator',       15000.00);

-- 3. USER_ACCOUNT
INSERT INTO USER_ACCOUNT (user_id, employee_person_id, username, password_hash, admin_user_id) VALUES
(1, 8, 'admin.youssef', 'sha256_demo_admin_001', NULL),
(2, 1, 'dr.ahmed',      'sha256_demo_doc_001',   1),
(3, 2, 'dr.sara',       'sha256_demo_doc_002',   1),
(4, 3, 'dr.khaled',     'sha256_demo_doc_003',   1),
(5, 4, 'nurse.mona',    'sha256_demo_nurse_001', 1),
(6, 7, 'nurse.rana',    'sha256_demo_nurse_002', 1),
(7, 5, 'rec.omar',      'sha256_demo_rec_001',   1),
(8, 6, 'rec.nadia',     'sha256_demo_rec_002',   1);

-- 4. DEPARTMENT
INSERT INTO DEPARTMENT (dept_id, code, name, manager_start_date, manager_person_id) VALUES
(1, 'ER',   'Emergency Medicine', NULL, NULL),
(2, 'CARD', 'Cardiology',         NULL, NULL),
(3, 'SURG', 'Trauma Surgery',     NULL, NULL);

-- 5. DEPARTMENT_LOCATION 
INSERT INTO DEPARTMENT_LOCATION (dept_id, location) VALUES
(1, 'Building A - Ground Floor'),
(1, 'Building A - Trauma Wing'),
(2, 'Building B - 2nd Floor'),
(3, 'Building A - 1st Floor');

-- 6. DISJOINT STAFF SUBTYPES (RECEPTIONIST, NURSE, DOCTOR)
INSERT INTO RECEPTIONIST (person_id) VALUES
(5),
(6);

INSERT INTO NURSE (person_id) VALUES
(4),
(7);

INSERT INTO DOCTOR (person_id, doctor_id, specialty, degree, dept_id) VALUES
(1, 'DOC-101', 'Emergency Medicine', 'MD', 1),
(2, 'DOC-102', 'Cardiology',         'MD', 2),
(3, 'DOC-103', 'Trauma Surgery',     'MD', 3);

-- Assign each department manager 
UPDATE DEPARTMENT
SET manager_person_id = 1, manager_start_date = '2022-01-01'
WHERE dept_id = 1;

UPDATE DEPARTMENT
SET manager_person_id = 2, manager_start_date = '2023-06-01'
WHERE dept_id = 2;

UPDATE DEPARTMENT
SET manager_person_id = 3, manager_start_date = '2024-02-15'
WHERE dept_id = 3;

-- 7. PATIENT
INSERT INTO PATIENT (person_id, patient_no, phone, address, medical_history, is_unidentified) VALUES
(9,  'PAT-2026-001', '01012345678', '15 El-Tahrir St, Cairo',  'Asthma',               FALSE),
(10, 'PAT-2026-002', '01198765432', '22 Maadi Rd, Cairo',      'No known allergies',   FALSE),
(11, 'PAT-2026-003', NULL,          NULL,                      NULL,                   TRUE),
(12, 'PAT-2026-004', '01244556677', '8 Heliopolis St, Cairo',  'Type 2 Diabetes',      FALSE),
(5,  'PAT-2026-005', '01233445566', '10 Nasr City, Cairo',     'Mild hypertension',    FALSE);

-- 8. ROOM & BED
INSERT INTO ROOM (room_id, room_no, location, type, status, dept_id) VALUES
(1, 'ER-101', 'Ground Floor - Zone 1', 'Trauma Bay',   'Occupied',  1),
(2, 'ER-102', 'Ground Floor - Zone 2', 'Observation',  'Available', 1),
(3, 'C-201',  '2nd Floor - East',      'Cardiac ICU',  'Available', 2),
(4, 'S-105',  '1st Floor - North',     'Recovery',     'Available', 3);

INSERT INTO BED (bed_id, bed_no, service_status, room_id) VALUES
(1, 'B1', 'Occupied',    1),
(2, 'B2', 'Available',   1),
(3, 'B1', 'Available',   2),
(4, 'B2', 'Maintenance', 2),
(5, 'B1', 'Available',   3),
(6, 'B1', 'Available',   4);

-- 9. CONTACT_REQUEST & CONTACT_MESSAGE
INSERT INTO CONTACT_REQUEST (request_id, name, phone, email, request_type, subject, submitted_at, status, receptionist_id) VALUES
(1, 'Heba Nabil',  '01055554444', 'heba@example.com',  'Inquiry',   'Emergency visiting hours',   '2026-12-20 09:30:00', 'Resolved',    5),
(2, 'Tarek Fawzy', '01122223333', 'tarek@example.com', 'Complaint', 'Ambulance entrance blocked', '2026-12-21 14:15:00', 'Open',        NULL),
(3, 'Laila Samir', '01099887766', 'laila@example.com', 'Inquiry',   'Medical report copy request','2026-12-24 11:00:00', 'In Progress', 6);

INSERT INTO CONTACT_MESSAGE (message_id, request_id, sender_receptionist_id, message_text, sent_at) VALUES
(1, 1, NULL, 'Hello, what are the visiting hours for the ER observation unit?',         '2026-12-20 09:30:00'),
(2, 1, 5,    'Hello Heba, ER observation allows one family member at a time 24/7.',     '2026-12-20 09:45:00'),
(3, 2, NULL, 'The ambulance lane near the main entrance was blocked by parked cars.',   '2026-12-21 14:15:00'),
(4, 3, NULL, 'How can I request a copy of my brother''s ER discharge summary?',         '2026-12-24 11:00:00'),
(5, 3, 6,    'Please bring a valid ID and the patient number to the ER reception desk.','2026-12-24 11:20:00');

-- 10. ER_VISIT
INSERT INTO ER_VISIT (visit_id, arrival_time, arrival_mode, chief_complaint, status, departure_time, disposition, destination, patient_id) VALUES
(1, '2026-12-22 10:00:00', 'Ambulance', 'Severe chest pain and shortness of breath', 'Completed', '2026-12-22 15:30:00', 'Admitted',   'Cardiac ICU - Room C-201', 9),
(2, '2026-12-23 11:20:00', 'Walk-in',   'High fever and persistent cough',           'Completed', '2026-12-23 13:45:00', 'Discharged', NULL,                       10),
(3, '2026-12-25 08:10:00', 'Ambulance', 'Unconscious after road traffic accident',   'Active',    NULL,                  NULL,         NULL,                       11),
(4, '2026-12-25 09:30:00', 'Walk-in',   'Dizziness and high blood glucose',          'Active',    NULL,                  NULL,         NULL,                       12);

-- 11. VITALS_RECORD (nurses record)
INSERT INTO VITALS_RECORD (vitals_id, visit_id, recorded_by, bp_sys, bp_dia, heart_rate, temperature, spo2, recorded_at) VALUES
(1, 1, 4, 150, 95, 110, 37.2, 93, '2026-12-22 10:05:00'),
(2, 1, 4, 130, 82,  88, 37.0, 97, '2026-12-22 12:00:00'),
(3, 2, 7, 118, 76,  92, 39.1, 98, '2026-12-23 11:25:00'),
(4, 3, 4,  95, 60, 120, 36.4, 91, '2026-12-25 08:15:00'),
(5, 4, 7, 142, 88,  96, 36.9, 98, '2026-12-25 09:35:00');

-- 12. TRIAGE_ASSESSMENT (Assessed by an employee; triage_level 1=Resuscitation .. 5=Non-Urgent)
INSERT INTO TRIAGE_ASSESSMENT (triage_id, visit_id, assessed_by, triage_level, assessed_at, notes) VALUES
(1, 1, 4, 2, '2026-12-22 10:07:00', 'Emergent - immediate ECG and cardiac consult'),
(2, 2, 7, 4, '2026-12-23 11:28:00', 'Less urgent - febrile, stable vitals'),
(3, 3, 1, 1, '2026-12-25 08:12:00', 'Resuscitation - immediate trauma bay allocation'),
(4, 4, 7, 3, '2026-12-25 09:38:00', 'Urgent - hyperglycemia monitoring required');

-- 13. BED_ASSIGNMENT (Only receptionists 5 and 6 can record bed assignments; no overlapping intervals)
INSERT INTO BED_ASSIGNMENT (assignment_id, visit_id, assigned_by, start_time, end_time, bed_id) VALUES
(1, 1, 5, '2026-12-22 10:15:00', '2026-12-22 13:00:00', 2),
(2, 1, 5, '2026-12-22 13:00:00', '2026-12-22 15:30:00', 5),
(3, 3, 6, '2026-12-25 08:14:00', NULL,                  1),
(4, 4, 6, '2026-12-25 09:40:00', NULL,                  3);

-- 14. PAYMENT 
INSERT INTO PAYMENT (payment_id, visit_id, amount, method, status, paid_at, refund_amount, refund_reason, refunded_at) VALUES
(1, 1, 1500.00, 'Card', 'Paid',     '2026-12-22 15:00:00', NULL,   NULL,                       NULL),
(2, 2,  350.00, 'Cash', 'Refunded', '2026-12-23 13:30:00', 100.00, 'Overcharged lab test fee', '2026-12-23 14:00:00'),
(3, 4,  400.00, 'Card', 'Pending',  NULL,                  NULL,   NULL,                       NULL);

-- 15. TREATMENT_RELATIONSHIP 
INSERT INTO TREATMENT_RELATIONSHIP (visit_id, doctor_person_id) VALUES
(1, 1),
(1, 2),
(2, 1),
(3, 1),
(3, 3),
(4, 1);

-- 16. MEDICATION
INSERT INTO MEDICATION (med_id, name, form) VALUES
(1, 'Aspirin 300mg',      'Tablet'),
(2, 'Nitroglycerin',      'Sublingual Tablet'),
(3, 'Paracetamol 500mg',  'Tablet'),
(4, 'Normal Saline 0.9%', 'IV Solution'),
(5, 'Regular Insulin',    'Injection');

-- 17. PRESCRIPTION 
INSERT INTO PRESCRIPTION (prescription_id, visit_id, doctor_person_id, prescribed_at) VALUES
(1, 1, 2, '2026-12-22 11:00:00'),
(2, 2, 1, '2026-12-23 12:30:00'),
(3, 4, 1, '2026-12-25 10:00:00');

-- 18. PRESCRIPTION_MEDICATION 
INSERT INTO PRESCRIPTION_MEDICATION (prescription_id, med_id, instructions) VALUES
(1, 1, 'Chew 1 tablet immediately'),
(1, 2, 'Place 1 tablet under tongue as needed for chest pain'),
(2, 3, 'Take 1 tablet every 6 hours after meals for fever'),
(3, 4, 'Administer 500ml IV over 2 hours'),
(3, 5, 'Administer 6 units subcutaneously as directed');

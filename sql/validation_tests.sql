-- ============================================================================
-- Emergency Management System (EMS) - Validation & Integrity Test Cases
-- (Checklist Item 6: Tests for invalid input and conflicting actions)
-- Run each statement individually in MySQL Workbench; every test below is
-- EXPECTED TO FAIL with a constraint error proving database integrity.
-- ============================================================================

USE emergency_management_system;

-- TEST 1: Invalid triage_level outside 1..5 (Expected: CHECK constraint error)
INSERT INTO TRIAGE_ASSESSMENT (visit_id, assessed_by, triage_level, notes)
VALUES (1, 4, 9, 'Invalid acuity level');

-- TEST 2: Negative payment amount (Expected: CHECK constraint error)
INSERT INTO PAYMENT (visit_id, amount, method, status)
VALUES (1, -250.00, 'Cash', 'Paid');

-- TEST 3: Invalid departure_time earlier than arrival_time (Expected: CHECK constraint error)
INSERT INTO ER_VISIT (arrival_time, arrival_mode, status, departure_time, patient_id)
VALUES ('2026-12-25 12:00:00', 'Walk-in', 'Completed', '2026-12-25 10:00:00', 9);

-- TEST 4: Non-nurse attempting to record vital signs (person_id=1 is a Doctor, not in NURSE)
-- Expected: FOREIGN KEY constraint error (fk_vitals_nurse)
INSERT INTO VITALS_RECORD (visit_id, recorded_by, bp_sys, bp_dia, heart_rate, temperature, spo2)
VALUES (1, 1, 120, 80, 75, 37.0, 99);

-- TEST 5: Non-receptionist attempting to assign a bed (person_id=4 is a Nurse, not in RECEPTIONIST)
-- Expected: FOREIGN KEY constraint error (fk_bed_assignment_receptionist)
INSERT INTO BED_ASSIGNMENT (visit_id, assigned_by, start_time, end_time, bed_id)
VALUES (2, 4, '2026-12-26 10:00:00', NULL, 2);

-- TEST 6: Duplicate prescription by the same doctor on the same ER visit
-- (Visit 1, Doctor 2 already has Prescription #1)
-- Expected: UNIQUE constraint error on (visit_id, doctor_person_id)
INSERT INTO PRESCRIPTION (visit_id, doctor_person_id)
VALUES (1, 2);

-- TEST 7: Prescription issued by a doctor who is NOT in TREATMENT_RELATIONSHIP for that visit
-- (Visit 2 was not treated by Doctor 3)
-- Expected: Composite FOREIGN KEY constraint error (fk_prescription_treatment)
INSERT INTO PRESCRIPTION (visit_id, doctor_person_id)
VALUES (2, 3);

-- TEST 8: Invalid ENUM value for ROOM.type (Expected: Data truncated / ENUM error)
INSERT INTO ROOM (room_no, location, type, status, dept_id)
VALUES ('X-999', 'Basement', 'Waiting Lounge', 'Available', 1);

-- TEST 9: Deleting a patient who has ER visits (Expected: ON DELETE RESTRICT error)
DELETE FROM PATIENT WHERE person_id = 9;

CREATE DATABASE IF NOT EXISTS emergency_management_system;
USE emergency_management_system;

-- ============================================================================
-- 1. IDENTITY & ACCESS TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS PERSON (
    person_id   INT NOT NULL AUTO_INCREMENT,
    ssn         VARCHAR(20) UNIQUE,
    name        VARCHAR(100),
    sex         CHAR(1) CHECK (sex IN ('M', 'F')),
    birth_date  DATE,
    PRIMARY KEY (person_id)
);

CREATE TABLE IF NOT EXISTS PATIENT (
    person_id       INT NOT NULL,
    patient_no      VARCHAR(30) NOT NULL UNIQUE,
    phone           VARCHAR(20),
    address         VARCHAR(255),
    medical_history TEXT,
    is_unidentified BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (person_id),
    CONSTRAINT fk_patient_person
        FOREIGN KEY (person_id) REFERENCES PERSON(person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS EMPLOYEE (
    person_id   INT NOT NULL,
    employee_id VARCHAR(30) NOT NULL UNIQUE,
    job_title   VARCHAR(100) NOT NULL,
    salary      DECIMAL(10, 2) CHECK (salary >= 0),
    PRIMARY KEY (person_id),
    CONSTRAINT fk_employee_person
        FOREIGN KEY (person_id) REFERENCES PERSON(person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS USER_ACCOUNT (
    user_id            INT NOT NULL AUTO_INCREMENT,
    employee_person_id INT NOT NULL UNIQUE,
    username           VARCHAR(50) NOT NULL UNIQUE,
    password_hash      VARCHAR(255) NOT NULL,
    admin_user_id      INT,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_user_account_employee
        FOREIGN KEY (employee_person_id) REFERENCES EMPLOYEE(person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_user_account_admin
        FOREIGN KEY (admin_user_id) REFERENCES USER_ACCOUNT(user_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

-- Disjoint staff subtypes of EMPLOYEE
CREATE TABLE IF NOT EXISTS RECEPTIONIST (
    person_id INT NOT NULL,
    PRIMARY KEY (person_id),
    CONSTRAINT fk_receptionist_employee
        FOREIGN KEY (person_id) REFERENCES EMPLOYEE(person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS NURSE (
    person_id INT NOT NULL,
    PRIMARY KEY (person_id),
    CONSTRAINT fk_nurse_employee
        FOREIGN KEY (person_id) REFERENCES EMPLOYEE(person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- ============================================================================
-- 2. DEPARTMENTS, DOCTORS, ROOMS & BEDS TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS DEPARTMENT (
    dept_id            INT NOT NULL AUTO_INCREMENT,
    code               VARCHAR(20) NOT NULL UNIQUE,
    name               VARCHAR(100) NOT NULL UNIQUE,
    manager_start_date DATE,
    manager_person_id  INT UNIQUE,
    PRIMARY KEY (dept_id)
);

CREATE TABLE IF NOT EXISTS DOCTOR (
    person_id INT NOT NULL,
    doctor_id VARCHAR(30) NOT NULL UNIQUE,
    specialty VARCHAR(100) NOT NULL,
    degree    VARCHAR(100),
    dept_id   INT NOT NULL,
    PRIMARY KEY (person_id),
    CONSTRAINT fk_doctor_employee
        FOREIGN KEY (person_id) REFERENCES EMPLOYEE(person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_doctor_department
        FOREIGN KEY (dept_id) REFERENCES DEPARTMENT(dept_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

ALTER TABLE DEPARTMENT
    ADD CONSTRAINT fk_department_manager
    FOREIGN KEY (manager_person_id) REFERENCES DOCTOR(person_id)
    ON DELETE SET NULL
    ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS DEPARTMENT_LOCATION (
    dept_id  INT NOT NULL,
    location VARCHAR(100) NOT NULL,
    PRIMARY KEY (dept_id, location),
    CONSTRAINT fk_dept_location_department
        FOREIGN KEY (dept_id) REFERENCES DEPARTMENT(dept_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS ROOM (
    room_id  INT NOT NULL AUTO_INCREMENT,
    room_no  VARCHAR(20) NOT NULL UNIQUE,
    location VARCHAR(100),
    type     ENUM('Trauma Bay', 'Observation', 'ICU', 'Cardiac ICU', 'Operating Room', 'Recovery', 'Isolation') NOT NULL,
    status   ENUM('Available', 'Occupied', 'Maintenance') NOT NULL DEFAULT 'Available',
    dept_id  INT NOT NULL,
    PRIMARY KEY (room_id),
    CONSTRAINT fk_room_department
        FOREIGN KEY (dept_id) REFERENCES DEPARTMENT(dept_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS BED (
    bed_id         INT NOT NULL AUTO_INCREMENT,
    bed_no         VARCHAR(20) NOT NULL,
    service_status ENUM('Available', 'Occupied', 'Maintenance') NOT NULL DEFAULT 'Available',
    room_id        INT NOT NULL,
    PRIMARY KEY (bed_id),
    UNIQUE (room_id, bed_no),
    CONSTRAINT fk_bed_room
        FOREIGN KEY (room_id) REFERENCES ROOM(room_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- ============================================================================
-- 3. CONTACT TICKETS TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS CONTACT_REQUEST (
    request_id      INT NOT NULL AUTO_INCREMENT,
    name            VARCHAR(100) NOT NULL,
    phone           VARCHAR(20),
    email           VARCHAR(100),
    request_type    ENUM('Inquiry', 'Complaint', 'Feedback', 'Support') NOT NULL,
    subject         VARCHAR(200) NOT NULL,
    submitted_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status          ENUM('Open', 'In Progress', 'Resolved', 'Closed') NOT NULL DEFAULT 'Open',
    receptionist_id INT,
    PRIMARY KEY (request_id),
    CONSTRAINT fk_contact_request_receptionist
        FOREIGN KEY (receptionist_id) REFERENCES RECEPTIONIST(person_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS CONTACT_MESSAGE (
    message_id             INT NOT NULL AUTO_INCREMENT,
    request_id             INT NOT NULL,
    sender_receptionist_id INT,
    message_text           TEXT NOT NULL,
    sent_at                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (message_id),
    CONSTRAINT fk_contact_message_request
        FOREIGN KEY (request_id) REFERENCES CONTACT_REQUEST(request_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_contact_message_sender
        FOREIGN KEY (sender_receptionist_id) REFERENCES RECEPTIONIST(person_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

-- ============================================================================
-- 4. EMERGENCY VISIT, VITALS, TRIAGE, PAYMENTS & BED ASSIGNMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS ER_VISIT (
    visit_id        INT NOT NULL AUTO_INCREMENT,
    arrival_time    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    arrival_mode    ENUM('Ambulance', 'Walk-in', 'Transfer', 'Police') NOT NULL,
    chief_complaint TEXT,
    status          ENUM('Active', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Active',
    departure_time  DATETIME,
    disposition     ENUM('Discharged', 'Admitted', 'Transferred', 'Left Without Being Seen', 'Deceased'),
    destination     VARCHAR(100),
    patient_id      INT NOT NULL,
    PRIMARY KEY (visit_id),
    CHECK (departure_time IS NULL OR departure_time >= arrival_time),
    CONSTRAINT fk_er_visit_patient
        FOREIGN KEY (patient_id) REFERENCES PATIENT(person_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS VITALS_RECORD (
    vitals_id   INT NOT NULL AUTO_INCREMENT,
    visit_id    INT NOT NULL,
    recorded_by INT NOT NULL,
    bp_sys      INT CHECK (bp_sys > 0),
    bp_dia      INT CHECK (bp_dia > 0),
    heart_rate  INT CHECK (heart_rate > 0),
    temperature DECIMAL(4, 1),
    spo2        INT CHECK (spo2 >= 0 AND spo2 <= 100),
    recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (vitals_id),
    CONSTRAINT fk_vitals_visit
        FOREIGN KEY (visit_id) REFERENCES ER_VISIT(visit_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_vitals_nurse
        FOREIGN KEY (recorded_by) REFERENCES NURSE(person_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS TRIAGE_ASSESSMENT (
    triage_id    INT NOT NULL AUTO_INCREMENT,
    visit_id     INT NOT NULL,
    assessed_by  INT NOT NULL,
    triage_level INT NOT NULL CHECK (triage_level >= 1 AND triage_level <= 5),
    assessed_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes        TEXT,
    PRIMARY KEY (triage_id),
    CONSTRAINT fk_triage_visit
        FOREIGN KEY (visit_id) REFERENCES ER_VISIT(visit_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_triage_employee
        FOREIGN KEY (assessed_by) REFERENCES EMPLOYEE(person_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS PAYMENT (
    payment_id    INT NOT NULL AUTO_INCREMENT,
    visit_id      INT NOT NULL,
    amount        DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
    method        ENUM('Cash', 'Card', 'Insurance', 'Bank Transfer') NOT NULL,
    status        ENUM('Pending', 'Paid', 'Refunded', 'Cancelled') NOT NULL DEFAULT 'Pending',
    paid_at       DATETIME,
    refund_amount DECIMAL(10, 2) CHECK (refund_amount >= 0),
    refund_reason VARCHAR(255),
    refunded_at   DATETIME,
    PRIMARY KEY (payment_id),
    CONSTRAINT fk_payment_visit
        FOREIGN KEY (visit_id) REFERENCES ER_VISIT(visit_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS BED_ASSIGNMENT (
    assignment_id INT NOT NULL AUTO_INCREMENT,
    visit_id      INT NOT NULL,
    assigned_by   INT NOT NULL,
    start_time    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_time      DATETIME,
    bed_id        INT NOT NULL,
    PRIMARY KEY (assignment_id),
    CHECK (end_time IS NULL OR end_time >= start_time),
    CONSTRAINT fk_bed_assignment_visit
        FOREIGN KEY (visit_id) REFERENCES ER_VISIT(visit_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_bed_assignment_receptionist
        FOREIGN KEY (assigned_by) REFERENCES RECEPTIONIST(person_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_bed_assignment_bed
        FOREIGN KEY (bed_id) REFERENCES BED(bed_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

-- ============================================================================
-- 5. TREATMENT & PRESCRIPTIONS TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS TREATMENT_RELATIONSHIP (
    visit_id         INT NOT NULL,
    doctor_person_id INT NOT NULL,
    PRIMARY KEY (visit_id, doctor_person_id),
    CONSTRAINT fk_treatment_visit
        FOREIGN KEY (visit_id) REFERENCES ER_VISIT(visit_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_treatment_doctor
        FOREIGN KEY (doctor_person_id) REFERENCES DOCTOR(person_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS PRESCRIPTION (
    prescription_id  INT NOT NULL AUTO_INCREMENT,
    visit_id         INT NOT NULL,
    doctor_person_id INT NOT NULL,
    prescribed_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (prescription_id),
    UNIQUE (visit_id, doctor_person_id),
    CONSTRAINT fk_prescription_treatment
        FOREIGN KEY (visit_id, doctor_person_id)
        REFERENCES TREATMENT_RELATIONSHIP(visit_id, doctor_person_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS MEDICATION (
    med_id INT NOT NULL AUTO_INCREMENT,
    name   VARCHAR(100) NOT NULL,
    form   VARCHAR(50),
    PRIMARY KEY (med_id),
    UNIQUE (name, form)
);

CREATE TABLE IF NOT EXISTS PRESCRIPTION_MEDICATION (
    prescription_id INT NOT NULL,
    med_id          INT NOT NULL,
    instructions    TEXT NOT NULL,
    PRIMARY KEY (prescription_id, med_id),
    CONSTRAINT fk_presc_med_prescription
        FOREIGN KEY (prescription_id) REFERENCES PRESCRIPTION(prescription_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_presc_med_medication
        FOREIGN KEY (med_id) REFERENCES MEDICATION(med_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

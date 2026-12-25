# Emergency Management System (EMS) — Data Dictionary

**Database Name:** `emergency_management_system`  
**Target DBMS:** MySQL 8.0+  
**Total Tables:** 22  
**Total Foreign Keys:** 29  

---

## Key Legend
- **PK**: Primary Key
- **FK**: Foreign Key
- **UQ**: Unique Constraint (Alternate Key)
- **NN**: `NOT NULL`
- **AI**: `AUTO_INCREMENT`

---

## 1. Identity & Access

### 1.1 `PERSON`
Stores common demographic attributes for all individuals in the system (total overlapping specialization into `PATIENT` and/or `EMPLOYEE`).

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `person_id` | `INT` | PK, NN, AI | — | Unique surrogate identifier for a person. |
| `ssn` | `VARCHAR(20)` | UQ | — | National ID / Social Security Number. Nullable for unidentified ER patients. |
| `name` | `VARCHAR(100)` | — | — | Full name of the person. Nullable for unidentified ER patients. |
| `sex` | `CHAR(1)` | `CHECK (sex IN ('M','F'))` | — | Biological sex (`M` or `F`). |
| `birth_date` | `DATE` | — | — | Date of birth (`YYYY-MM-DD`). Nullable for unidentified patients. |

---

### 1.2 `PATIENT`
Subtype of `PERSON` storing clinical registration and contact details for patients.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `person_id` | `INT` | PK, FK, NN | `PERSON(person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Shared primary key linking to `PERSON`. |
| `patient_no` | `VARCHAR(30)` | UQ, NN | — | Hospital-assigned unique patient number (e.g., `PAT-2026-001`). |
| `phone` | `VARCHAR(20)` | — | — | Patient contact phone number. |
| `address` | `VARCHAR(255)` | — | — | Residential address. |
| `medical_history` | `TEXT` | — | — | Summary of known conditions, allergies, or past history. |
| `is_unidentified` | `BOOLEAN` | NN, `DEFAULT FALSE` | — | `TRUE` if the patient arrived without confirmed identity; `FALSE` otherwise. |

---

### 1.3 `EMPLOYEE`
Subtype of `PERSON` storing employment details for hospital staff.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `person_id` | `INT` | PK, FK, NN | `PERSON(person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Shared primary key linking to `PERSON`. |
| `employee_id` | `VARCHAR(30)` | UQ, NN | — | Unique staff identifier (e.g., `EMP-1001`). |
| `job_title` | `VARCHAR(100)` | NN | — | Official job title (e.g., `ER Charge Nurse`, `System Administrator`). |
| `salary` | `DECIMAL(10, 2)` | `CHECK (salary >= 0)` | — | Monthly/base salary amount. |

---

### 1.4 `USER_ACCOUNT`
System login credentials for employees (at most one login per employee; each login has at most one managing administrator).

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `INT` | PK, NN, AI | — | Unique login account identifier. |
| `employee_person_id` | `INT` | FK, UQ, NN | `EMPLOYEE(person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Employee who owns this account (1:1). |
| `username` | `VARCHAR(50)` | UQ, NN | — | Unique login username. |
| `password_hash` | `VARCHAR(255)` | NN | — | Hashed password (never stored as plain text). |
| `admin_user_id` | `INT` | FK | `USER_ACCOUNT(user_id)` (`ON DELETE SET NULL`, `ON UPDATE CASCADE`) | Self-referencing FK to the administrator account managing this login, or `NULL`. |

---

### 1.5 `RECEPTIONIST`
Disjoint staff subtype of `EMPLOYEE`. Only receptionists can handle contact tickets and record bed assignments/transfers.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `person_id` | `INT` | PK, FK, NN | `EMPLOYEE(person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Shared primary key linking to `EMPLOYEE`. |

---

### 1.6 `NURSE`
Disjoint staff subtype of `EMPLOYEE`. Only nurses can record patient vital signs.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `person_id` | `INT` | PK, FK, NN | `EMPLOYEE(person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Shared primary key linking to `EMPLOYEE`. |

---

### 1.7 `DOCTOR`
Disjoint staff subtype of `EMPLOYEE` storing clinical credentials and department membership.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `person_id` | `INT` | PK, FK, NN | `EMPLOYEE(person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Shared primary key linking to `EMPLOYEE`. |
| `doctor_id` | `VARCHAR(30)` | UQ, NN | — | Unique physician license/staff code (e.g., `DOC-101`). |
| `specialty` | `VARCHAR(100)` | NN | — | Medical specialty (e.g., `Emergency Medicine`, `Cardiology`). |
| `degree` | `VARCHAR(100)` | — | — | Academic/medical degree (e.g., `MD`). |
| `dept_id` | `INT` | FK, NN | `DEPARTMENT(dept_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Department where the doctor works (each doctor belongs to one department). |

---

## 2. Departments, Rooms & Beds

### 2.1 `DEPARTMENT`
Hospital clinical departments and their designated manager.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `dept_id` | `INT` | PK, NN, AI | — | Unique department identifier. |
| `code` | `VARCHAR(20)` | UQ, NN | — | Short unique department code (e.g., `ER`, `CARD`). |
| `name` | `VARCHAR(100)` | UQ, NN | — | Unique department name (e.g., `Emergency Medicine`). |
| `manager_start_date` | `DATE` | — | — | Date when the current manager started managing the department. |
| `manager_person_id` | `INT` | FK, UQ | `DOCTOR(person_id)` (`ON DELETE SET NULL`, `ON UPDATE CASCADE`) | Doctor managing the department (must belong to this department). |

---

### 2.2 `DEPARTMENT_LOCATION`
Multivalued attribute table storing one or more physical locations for each department.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `dept_id` | `INT` | PK, FK, NN | `DEPARTMENT(dept_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Department identifier (part of composite PK). |
| `location` | `VARCHAR(100)` | PK, NN | — | Physical wing/floor location (part of composite PK). |

---

### 2.3 `ROOM`
Clinical rooms belonging to a department (e.g., Trauma Bay, Observation, ICU).

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `room_id` | `INT` | PK, NN, AI | — | Unique room identifier. |
| `room_no` | `VARCHAR(20)` | UQ, NN | — | Unique room number/label (e.g., `ER-101`). |
| `location` | `VARCHAR(100)` | — | — | Floor/zone description of the room. |
| `type` | `ENUM('Trauma Bay','Observation','ICU','Cardiac ICU','Operating Room','Recovery','Isolation')` | NN | — | Room category. |
| `status` | `ENUM('Available','Occupied','Maintenance')` | NN, `DEFAULT 'Available'` | — | Current operational status of the room. |
| `dept_id` | `INT` | FK, NN | `DEPARTMENT(dept_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Owning department. |

---

### 2.4 `BED`
Individual beds inside hospital rooms.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `bed_id` | `INT` | PK, NN, AI | — | Unique bed identifier. |
| `bed_no` | `VARCHAR(20)` | NN, UQ (`room_id`, `bed_no`) | — | Bed label unique within its room (e.g., `B1`, `B2`). |
| `service_status` | `ENUM('Available','Occupied','Maintenance')` | NN, `DEFAULT 'Available'` | — | Availability/service state of the bed. |
| `room_id` | `INT` | FK, NN | `ROOM(room_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Room containing this bed. |

---

## 3. Contact Tickets

### 3.1 `CONTACT_REQUEST`
Public visitor inquiry/complaint tickets. Guests do not need a patient record or login account to open a ticket.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `request_id` | `INT` | PK, NN, AI | — | Unique ticket identifier. |
| `name` | `VARCHAR(100)` | NN | — | Name of the guest submitting the ticket. |
| `phone` | `VARCHAR(20)` | — | — | Guest phone number. |
| `email` | `VARCHAR(100)` | — | — | Guest email address. |
| `request_type` | `ENUM('Inquiry','Complaint','Feedback','Support')` | NN | — | Ticket category. |
| `subject` | `VARCHAR(200)` | NN | — | Short subject line for the ticket. |
| `submitted_at` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Timestamp when the ticket was created. |
| `status` | `ENUM('Open','In Progress','Resolved','Closed')` | NN, `DEFAULT 'Open'` | — | Current ticket status. |
| `receptionist_id` | `INT` | FK | `RECEPTIONIST(person_id)` (`ON DELETE SET NULL`, `ON UPDATE CASCADE`) | Assigned receptionist; remains `NULL` until a receptionist claims the ticket. |

---

### 3.2 `CONTACT_MESSAGE`
Conversation thread messages belonging to a contact ticket.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `message_id` | `INT` | PK, NN, AI | — | Unique message identifier. |
| `request_id` | `INT` | FK, NN | `CONTACT_REQUEST(request_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Parent contact ticket. |
| `sender_receptionist_id` | `INT` | FK | `RECEPTIONIST(person_id)` (`ON DELETE SET NULL`, `ON UPDATE CASCADE`) | Receptionist who sent the reply; `NULL` indicates the guest wrote the message. |
| `message_text` | `TEXT` | NN | — | Body of the message. |
| `sent_at` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Timestamp when the message was sent. |

---

## 4. Emergency Visits, Vitals, Triage, Payments & Bed Assignments

### 4.1 `ER_VISIT`
Tracks an emergency room visit from arrival to departure/disposition. Care can begin without a bed, payment, or confirmed identity.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `visit_id` | `INT` | PK, NN, AI | — | Unique ER visit identifier. |
| `arrival_time` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Date and time the patient arrived at the ER. |
| `arrival_mode` | `ENUM('Ambulance','Walk-in','Transfer','Police')` | NN | — | Mode of arrival. |
| `chief_complaint` | `TEXT` | — | — | Primary reason/symptom reported on arrival. |
| `status` | `ENUM('Active','Completed','Cancelled')` | NN, `DEFAULT 'Active'` | — | Current visit status. |
| `departure_time` | `DATETIME` | `CHECK (departure_time IS NULL OR departure_time >= arrival_time)` | — | Date and time the visit ended; `NULL` while active. |
| `disposition` | `ENUM('Discharged','Admitted','Transferred','Left Without Being Seen','Deceased')` | — | — | Outcome at departure; `NULL` while active. |
| `destination` | `VARCHAR(100)` | — | — | Target ward/facility for inpatient admission or transfer. |
| `patient_id` | `INT` | FK, NN | `PATIENT(person_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Patient associated with this visit. |

---

### 4.2 `VITALS_RECORD`
Time-stamped physiological measurements recorded exclusively by nurses during an ER visit.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `vitals_id` | `INT` | PK, NN, AI | — | Unique vitals record identifier. |
| `visit_id` | `INT` | FK, NN | `ER_VISIT(visit_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | ER visit this measurement belongs to. |
| `recorded_by` | `INT` | FK, NN | `NURSE(person_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Nurse who recorded the vitals. |
| `bp_sys` | `INT` | `CHECK (bp_sys > 0)` | — | Systolic blood pressure (mmHg). |
| `bp_dia` | `INT` | `CHECK (bp_dia > 0)` | — | Diastolic blood pressure (mmHg). |
| `heart_rate` | `INT` | `CHECK (heart_rate > 0)` | — | Heart rate in beats per minute (bpm). |
| `temperature` | `DECIMAL(4, 1)` | — | — | Body temperature in °C. |
| `spo2` | `INT` | `CHECK (spo2 >= 0 AND spo2 <= 100)` | — | Blood oxygen saturation percentage (%). |
| `recorded_at` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Timestamp when vitals were recorded. |

---

### 4.3 `TRIAGE_ASSESSMENT`
Severity assessment records kept separate from vitals, performed by an employee for an ER visit.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `triage_id` | `INT` | PK, NN, AI | — | Unique triage assessment identifier. |
| `visit_id` | `INT` | FK, NN | `ER_VISIT(visit_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | ER visit being assessed. |
| `assessed_by` | `INT` | FK, NN | `EMPLOYEE(person_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Staff member who performed the triage assessment. |
| `triage_level` | `INT` | NN, `CHECK (triage_level >= 1 AND triage_level <= 5)` | — | Acuity level (`1` = Resuscitation/most urgent to `5` = Non-urgent). |
| `assessed_at` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Timestamp of the triage assessment. |
| `notes` | `TEXT` | — | — | Clinical triage notes. |

---

### 4.4 `PAYMENT`
Billing, payment, and refund records linked to an ER visit.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `payment_id` | `INT` | PK, NN, AI | — | Unique payment identifier. |
| `visit_id` | `INT` | FK, NN | `ER_VISIT(visit_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | ER visit being billed. |
| `amount` | `DECIMAL(10, 2)` | NN, `CHECK (amount >= 0)` | — | Total billed/paid amount. |
| `method` | `ENUM('Cash','Card','Insurance','Bank Transfer')` | NN | — | Payment method. |
| `status` | `ENUM('Pending','Paid','Refunded','Cancelled')` | NN, `DEFAULT 'Pending'` | — | Payment status. |
| `paid_at` | `DATETIME` | — | — | Timestamp when payment was completed. |
| `refund_amount` | `DECIMAL(10, 2)` | `CHECK (refund_amount >= 0)` | — | Refunded amount if a refund occurred. |
| `refund_reason` | `VARCHAR(255)` | — | — | Reason for refund or cancellation. |
| `refunded_at` | `DATETIME` | — | — | Timestamp when the refund was processed. |

---

### 4.5 `BED_ASSIGNMENT`
Records bed allocations and transfers for an ER visit. Only receptionists can record bed assignments; intervals must not overlap for the same bed or visit.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `assignment_id` | `INT` | PK, NN, AI | — | Unique bed assignment identifier. |
| `visit_id` | `INT` | FK, NN | `ER_VISIT(visit_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | ER visit assigned to the bed. |
| `assigned_by` | `INT` | FK, NN | `RECEPTIONIST(person_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Receptionist who recorded the assignment. |
| `start_time` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Start timestamp of bed occupancy. |
| `end_time` | `DATETIME` | `CHECK (end_time IS NULL OR end_time >= start_time)` | — | End timestamp of bed occupancy; `NULL` if currently occupying the bed. |
| `bed_id` | `INT` | FK, NN | `BED(bed_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Assigned bed. |

---

## 5. Treatment & Prescriptions

### 5.1 `TREATMENT_RELATIONSHIP`
Associative entity recording which doctors treated a patient during an ER visit (each doctor recorded at most once per visit, even if no medication is prescribed).

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `visit_id` | `INT` | PK, FK, NN | `ER_VISIT(visit_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | ER visit (part of composite PK). |
| `doctor_person_id` | `INT` | PK, FK, NN | `DOCTOR(person_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Treating doctor (part of composite PK). |

---

### 5.2 `PRESCRIPTION`
Prescriptions issued by a treating doctor for an ER visit. At most one prescription per `(visit_id, doctor_person_id)`.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `prescription_id` | `INT` | PK, NN, AI | — | Unique prescription identifier. |
| `visit_id` | `INT` | FK, UQ (`visit_id`, `doctor_person_id`), NN | `TREATMENT_RELATIONSHIP(visit_id, doctor_person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Visit part of the unique composite foreign key. |
| `doctor_person_id` | `INT` | FK, UQ (`visit_id`, `doctor_person_id`), NN | `TREATMENT_RELATIONSHIP(visit_id, doctor_person_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Doctor part of the unique composite foreign key. |
| `prescribed_at` | `DATETIME` | NN, `DEFAULT CURRENT_TIMESTAMP` | — | Timestamp when the prescription was issued. |

---

### 5.3 `MEDICATION`
Catalog of available medications and their dosage forms.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `med_id` | `INT` | PK, NN, AI | — | Unique medication identifier. |
| `name` | `VARCHAR(100)` | NN, UQ (`name`, `form`) | — | Medication name and strength (e.g., `Aspirin 300mg`). |
| `form` | `VARCHAR(50)` | UQ (`name`, `form`) | — | Dosage form (e.g., `Tablet`, `IV Solution`, `Injection`). |

---

### 5.4 `PRESCRIPTION_MEDICATION`
Junction table listing one or more medications and their dosage instructions for each prescription.

| Column | Data Type | Constraints | References | Description |
| :--- | :--- | :--- | :--- | :--- |
| `prescription_id` | `INT` | PK, FK, NN | `PRESCRIPTION(prescription_id)` (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) | Prescription identifier (part of composite PK). |
| `med_id` | `INT` | PK, FK, NN | `MEDICATION(med_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) | Medication identifier (part of composite PK). |
| `instructions` | `TEXT` | NN | — | Dosage, frequency, and administration instructions for this medication. |

---

## 6. Business Rules & Integrity Notes
- **Total Overlapping Specialization (`PERSON`):** Every person is a `PATIENT`, an `EMPLOYEE`, or both (sharing `person_id`).
- **Partial Disjoint Specialization (`EMPLOYEE`):** An employee belongs to at most one of `RECEPTIONIST`, `NURSE`, or `DOCTOR` (general staff such as System Administrators have no subtype row).
- **Circular FK Handling:** `DEPARTMENT.manager_person_id` → `DOCTOR(person_id)` is added via `ALTER TABLE` immediately after `DOCTOR` is created (all other 28 foreign keys are defined inline inside `CREATE TABLE`). During population, departments are inserted with `manager_person_id = NULL` first, then updated after doctors are inserted.
- **Role-Based Actions Enforced by FKs:**
  - Only `NURSE` can record `VITALS_RECORD`.
  - Only `RECEPTIONIST` can handle `CONTACT_REQUEST`, send staff `CONTACT_MESSAGE` replies, and record `BED_ASSIGNMENT`.
  - Only `DOCTOR` can participate in `TREATMENT_RELATIONSHIP` and issue `PRESCRIPTION` (and only for a visit they actually treated, enforced by the composite FK).
- **Application / Validation Rules (for later testing milestone):**
  - Department manager (`DEPARTMENT.manager_person_id`) must belong to that same department (`DOCTOR.dept_id = DEPARTMENT.dept_id`).
  - `BED_ASSIGNMENT` time intervals must not overlap for the same `bed_id` or the same `visit_id`.
  - Disjointness of `RECEPTIONIST`, `NURSE`, and `DOCTOR` subtypes.

# UrgentCare — Emergency Management System (EMS)

A full-stack **Emergency Department Management System** built with **React**, **Node.js (Express)**, and **MySQL**, designed around real emergency room workflows where immediate patient care begins on arrival without requiring upfront identity confirmation, a bed assignment, or payment.

---

## 1. Project Overview

### Problem Statement
Hospital emergency departments face critical coordination challenges under severe time pressure: patients often arrive unconscious or unidentified without documents, multiple staff roles (doctors, nurses, receptionists, and administrators) must record clinical and operational data simultaneously without overriding each other's responsibilities, beds must never be double-booked across overlapping intervals, and family members need a way to inquire without disrupting clinical care. Traditional paper logs or loosely structured apps lead to lost clinical history, conflicting bed assignments, and weak accountability.

### Purpose & Scope
**UrgentCare EMS** solves these problems by modeling the complete lifecycle of an emergency visit in a normalized relational database — from ambulance/walk-in arrival (including unidentified trauma patients) and ESI triage to nurse-only vital signs monitoring, physician treatments and prescriptions, overlap-checked bed assignments/transfers, billing/refunds, family support tickets, and live SQL analytical reporting.

### Core Use Cases
1. **1-Step ER Intake & Unidentified Arrival:** Register a new, returning, or unidentified patient (`is_unidentified = TRUE`) and open an active `ER_VISIT` immediately with automatic `PAT-YYYY-XXX` numbering.
2. **Post-Arrival Identification & Structured Departure:** Confirm an unidentified patient's identity (`PERSON`/`PATIENT` update in place) and record departure time, disposition (`Discharged`, `Admitted`, `Transferred`, `Left Without Being Seen`, `Deceased`), and destination.
3. **Clinical Vitals & Triage Separation:** Record time-stamped vital signs (`VITALS_RECORD`, Nurse-only) separately from ESI 1–5 severity assessments (`TRIAGE_ASSESSMENT`).
4. **Treatment Participation & Prescriptions:** Record treating physicians (`TREATMENT_RELATIONSHIP`) even without medication, and issue at most one `PRESCRIPTION` per doctor per visit with one or more medications and dosage instructions (`PRESCRIPTION_MEDICATION`).
5. **Overlap-Checked Bed Allocation & Transfers:** Assign, transfer, and release ER beds (`BED_ASSIGNMENT`, Receptionist-only) while preventing overlapping time intervals for the same bed or visit.
6. **Billing, Payments & Refunds:** Record payments across multiple methods, transition `Pending` payments to `Paid`/`Cancelled`, and process partial or full simulated refunds without exceeding the paid amount.
7. **Public Family Support Desk:** Allow guests and families to open and track support tickets without logging in (`CONTACT_REQUEST` / `CONTACT_MESSAGE`), while receptionists claim tickets and post attributed replies.
8. **Staff Management & Analytical Reporting:** Add/edit/delete staff across disjoint subtypes (respecting `ON DELETE RESTRICT`), assign same-department managers, and inspect live SQL reports (`JOIN`, `GROUP BY`, `HAVING`, `NOT EXISTS`).

### Key Clinical & Operational Features
- **Public Visitor & Family Portal:**
  - Modern emergency clinic landing page with live ER readiness indicators and clinical performance dashboards.
  - Searchable **Doctors Directory** filterable by name, specialty, and department.
  - **Family & Visitor Support Desk** where a patient's family can open and track support tickets (optionally referencing a Patient ID) without needing an account.
- **Fast 1-Step ER Intake:**
  - Register a new patient and open an `ER_VISIT` in a single step with automatic sequential `patient_no` generation (`PAT-YYYY-XXX`).
  - **Fast Unidentified Trauma Arrival** mode for unconscious/unknown patients (`is_unidentified = TRUE`, nullable SSN/name/birth date), with a dedicated **Identify** workflow once family confirms identity.
  - Quick chief-complaint chips and structured departure recording (`departure_time`, `disposition`, and `destination` for inpatient admissions or transfers).
- **Role-Based Staff Portal:**
  - **Admin:** Manage staff directory (Add / Edit / Delete staff respecting `ON DELETE RESTRICT`), assign department managers (enforcing that a manager works in that same department), and oversee operations.
  - **Doctor:** Record treatment participation (`TREATMENT_RELATIONSHIP`), issue and edit prescriptions (`PRESCRIPTION` — at most one per doctor per visit — with one or more medications in `PRESCRIPTION_MEDICATION`), and record/edit triage assessments.
  - **Nurse:** Exclusively authorized to record and edit patient vital signs (`VITALS_RECORD`: systolic/diastolic BP, heart rate, temperature, SpO2) and perform separate triage assessments (`TRIAGE_ASSESSMENT`, ESI levels 1–5).
  - **Receptionist:** Exclusively authorized to assign/transfer/release ER beds (`BED_ASSIGNMENT` with strict non-overlapping time validation for both bed and visit), claim/reply to family support tickets (`CONTACT_REQUEST` / `CONTACT_MESSAGE`), and manage billing, payments, and simulated refunds (`PAYMENT`).

### Assumptions & Ethics
- All patient, staff, and clinical records are **100% synthetic data** created for educational purposes.
- Payments and refunds are simulated within the application.
- Clinical and financial audit records (`ER_VISIT`, `VITALS_RECORD`, `TRIAGE_ASSESSMENT`, `BED_ASSIGNMENT`, `PAYMENT`) are protected against hard deletion via `ON DELETE RESTRICT` and lifecycle statuses (`Completed`, `Cancelled`, `Refunded`).

---

## 2. Technical Architecture

| Layer | Technology | Hosting (Free Tier) |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router 6, Lucide Icons, Custom CSS Design Tokens | **Vercel** |
| **Backend API** | Node.js, Express 4, `mysql2/promise`, JWT Authentication (`jsonwebtoken`) | **Vercel Serverless Functions** |
| **Database** | MySQL 8.0 (`emergency_management_system` — 22 tables, 29 foreign keys) | **Aiven for MySQL** (or local MySQL) |

### Repository Structure
```text
├── sql/
│   ├── schema.sql           # Complete MySQL DDL (22 tables, 29 foreign keys, ENUMs & CHECKs)
│   ├── sample_data.sql      # Synthetic dataset populating all 22 tables
│   ├── reports.sql          # 5 SQL analytical reports (joins, GROUP BY, HAVING, NOT EXISTS)
│   ├── validation_tests.sql # Invalid-input & conflict test cases (CHECK, UNIQUE, FK, RESTRICT)
│   └── data_dictionary.md   # Full table-by-table and column-by-column data dictionary
├── server/
│   ├── api/index.js         # Vercel serverless entry point
│   ├── vercel.json          # Backend routing config
│   ├── .env.example         # Required environment variables template
│   └── src/
│       ├── index.js         # Express app setup & MySQL error translation
│       ├── config/db.js     # mysql2 connection pool (supports local & SSL cloud MySQL)
│       ├── middleware/auth.js # JWT verification & requireRole(...) RBAC guard
│       └── routes/          # Modular REST API routes (auth, public, visits, clinical,
│                            # treatments, beds, payments, tickets, reports, admin)
└── client/
    ├── vercel.json          # SPA rewrite config for React Router
    ├── public/images/       # Hero photography, ambulance banner & animated login SVG
    └── src/
        ├── api/client.js    # Fetch wrapper using VITE_API_URL or Vite /api proxy
        ├── context/AuthContext.jsx # Session & role state
        ├── components/      # Navbar, Footer, PortalLayout, ProtectedRoute, Reveal
        └── pages/
            ├── public/      # Home, Doctors, Contact, Login
            └── portal/      # Dashboard, Visits, Clinical, Treatments, Beds, Payments, Tickets, Reports, Admin
```

### Database & Integrity Highlights
- **22 Normalized Tables** implementing EERD specializations (`PERSON` → overlapping `PATIENT`/`EMPLOYEE`; `EMPLOYEE` → partial disjoint `DOCTOR`/`NURSE`/`RECEPTIONIST`), multivalued attributes (`DEPARTMENT_LOCATION`), circular FKs (`DEPARTMENT.manager_person_id` ↔ `DOCTOR.dept_id`), and a unique composite FK (`PRESCRIPTION(visit_id, doctor_person_id)` → `TREATMENT_RELATIONSHIP`).
- **Security & Validation:** All SQL queries use parameterized `?` placeholders (`mysql2`) to prevent SQL injection; role checks and business rules (e.g., bed overlap checks, same-department manager validation, range/timestamp checks) are enforced at both API and database levels.

---

## 3. Local Setup & Running Instructions

### Step 1: Database Setup (MySQL Workbench)
1. Connect to your MySQL server (local or Aiven Cloud).
2. Execute `sql/schema.sql` to create `emergency_management_system` and all 22 tables.
3. Execute `sql/sample_data.sql` to load the synthetic dataset.
4. *(Optional)* Execute `sql/reports.sql` to run the 5 SQL reports directly.

### Step 2: Backend (`server/`)
Requires **Node.js 18+**.
```bash
cd server
cp .env.example .env
# Edit .env with your DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL, JWT_SECRET
npm install
npm run dev
```
The API runs on `http://localhost:5000` (health check: `GET /api/health`).

### Step 3: Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api/*` to `http://localhost:5000` automatically).

---

## 4. Demo Staff Login Credentials

All seeded demo accounts accept password **`demo123`** (or use the 1-click **Quick Demo Sign-In** buttons on `/login`):

| Role | Username | Password | Key Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin.youssef` | `demo123` | Add/Edit/Delete staff, assign department managers, full portal visibility |
| **Doctor** | `dr.ahmed` | `demo123` | Record treatments, issue & edit own prescriptions, record/edit triage |
| **Nurse** | `nurse.mona` | `demo123` | Record & edit vital signs (`VITALS_RECORD`), record/edit triage |
| **Receptionist** | `rec.omar` | `demo123` | Assign/release beds (overlap-checked), payments & refunds, claim & reply to tickets |

---

## 5. User Guide

### Public Visitor & Family Portal
- **Home (`/`):** View live ER bed readiness and clinic overview.
- **Doctors Directory (`/doctors`):** Search physicians by name or specialty and filter by department.
- **Family Support Desk (`/contact`):** Open a support ticket without creating an account, or track an existing conversation (e.g., Ticket `#1` with `heba@example.com`) and post follow-up messages.

### Staff Portal (`/portal` — Role-Based Workflows)
Sign in via `/login` using any demo account above (or the 1-click Quick Demo buttons):
1. **Patients & ER Visits (`/portal/visits` — All Staff):** Use the 1-step intake tabs to admit a *New Patient*, a *Fast Unidentified Arrival*, or a *Returning Patient*. Click **Identify** on unidentified visits once identity is confirmed, and **Depart** to record disposition and destination.
2. **Vitals & Triage (`/portal/clinical` — Admin, Doctor, Nurse):** Nurses exclusively record and edit vital signs (`VITALS_RECORD`); Doctors, Nurses, and Admins record and update ESI 1–5 triage assessments (`TRIAGE_ASSESSMENT`).
3. **Treatments & Rx (`/portal/treatments` — Admin, Doctor):** Doctors record treatment participation on an ER visit and issue/edit their own prescription (at most one per doctor per visit) with one or more medications.
4. **Beds & Rooms (`/portal/beds` — Admin, Receptionist):** Receptionists assign active ER visits to available beds and release beds before transferring a patient to another room.
5. **Payments & Refunds (`/portal/payments` — Admin, Receptionist):** Record visit payments, mark pending bills as `Paid` or `Cancelled`, and process partial/full refunds with a required reason.
6. **Support Tickets (`/portal/tickets` — Admin, Receptionist):** Receptionists claim open family tickets, update ticket status, and post replies preserving the original sender.
7. **SQL Reports (`/portal/reports` — All Staff):** View 6 live analytical SQL reports directly from MySQL.
8. **Admin Management (`/portal/admin` — Admin only):** Add new staff (`PERSON` + `EMPLOYEE` + subtype + `USER_ACCOUNT` in one transaction), edit job title/salary, delete staff (blocked by `ON DELETE RESTRICT` when clinical history exists), and assign department managers from within the same department.

---

## 6. Validation & Conflict Testing

Database integrity and business-rule conflicts are verified at both the **SQL layer** and the **API layer**:
- **SQL Constraint Tests (`sql/validation_tests.sql`):** 9 runnable negative test cases covering `CHECK` constraints (invalid triage level `9`, negative payment amount, `departure_time < arrival_time`), subtype `FOREIGN KEY` enforcement (non-nurse recording vitals, non-receptionist assigning a bed), composite `UNIQUE` & `FOREIGN KEY` on `PRESCRIPTION`, invalid `ENUM` values, and `ON DELETE RESTRICT`.
- **API & Business-Rule Conflict Tests:**
  - `409 Conflict` when assigning an already-occupied bed, overlapping an existing bed/visit interval, or assigning a bed in `Maintenance`.
  - `409 Conflict` when a doctor attempts to issue a second prescription on the same ER visit, or when deleting a staff member with clinical/audit records.
  - `400 Bad Request` when assigning a department manager who belongs to a different department, submitting a refund exceeding the payment amount, or omitting `destination` for `Admitted`/`Transferred` departures.
  - `403 Forbidden` when an unauthorized role attempts a restricted action (e.g., Doctor recording vitals or Nurse assigning beds).

---

## 7. Individual Contribution Statement

| Team Member | Key Contributions |
| :--- | :--- |
| **Abdelrhman Ameen** (`Abdelrhman-Ameen`) | Led major design and refinement of the **Database Schema (EERD v2)** and **ER-to-Relational Mapping** (normalization, specialization hierarchies, constraints, and bed/visit consistency fixes); contributed to **UI/UX design and portal improvements** (including surfacing live SQL reports and refining intake/bed workflows). |
| **[Team Member 2]** | *(Add individual contributions here before final submission)* |
| **[Team Member 3]** | *(Add individual contributions here before final submission)* |

# UrgentCare — Emergency Management System (EMS)

A full-stack **Emergency Department Management System** built with **React**, **Node.js (Express)**, and **MySQL**, designed around real emergency room workflows where immediate patient care begins on arrival without requiring upfront identity confirmation, a bed assignment, or payment.

---

## 1. Project Overview

### Purpose & Scope
Emergency departments operate under high urgency where multiple clinical and administrative roles must coordinate simultaneously. **UrgentCare EMS** models the complete lifecycle of an emergency visit — from ambulance/walk-in arrival and triage to vital signs monitoring, physician treatment, prescriptions, bed transfers, billing/refunds, and family support tickets.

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
            └── portal/      # Dashboard, Visits, Clinical, Treatments, Beds, Payments, Tickets, Admin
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

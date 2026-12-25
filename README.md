# UrgentCare — Emergency Management System (EMS)

Full-stack Hospital Emergency Management System built with **React (Vite + React Router)**, **Node.js (Express + `mysql2`)**, and **MySQL**.

---

## 1. Database Setup (MySQL)

1. Open **MySQL Workbench** (or MySQL CLI) and run the SQL scripts in order:
   1. `sql/01_schema.sql` — Creates `emergency_management_system` with all 22 tables and 29 foreign keys.
   2. `sql/02_sample_data.sql` — Populates all 22 tables with synthetic healthcare data.
   3. *(Optional)* `sql/03_reports.sql` — Runs the 6 analytical SQL reports directly in Workbench.
   4. *(Optional)* `sql/04_validation_tests.sql` — Run statements individually to verify database constraint rejections.

---

## 2. Backend Setup (`server/`)

> Requires **Node.js 18+**.

```bash
cd server
cp .env.example .env
# Edit .env and set your DB_USER and DB_PASSWORD
npm install
npm run dev
```

The Express API starts on `http://localhost:5000`.

---

## 3. Frontend Setup (`client/`)

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

---

## 4. Demo Staff Login Credentials

All seeded demo accounts in `02_sample_data.sql` accept password **`demo123`** (or click any 1-click demo button on `/login`):

| Role | Username | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin.youssef` | `demo123` | Staff directory, assign department managers, all reports |
| **Doctor** | `dr.ahmed` | `demo123` | Record treatments, issue prescriptions + medications, triage |
| **Nurse** | `nurse.mona` | `demo123` | Record vital signs (`VITALS_RECORD`), triage assessments |
| **Receptionist** | `rec.omar` | `demo123` | Assign/release beds (overlap-checked), claim & reply to guest tickets |

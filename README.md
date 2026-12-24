# Saarthi – School Support & Coordination Platform

Saarthi is a full-stack web application designed to help government schools, teachers, school leads, and educational volunteers coordinate daily operations, track student attendance and welfare, manage teacher staffing, and report volunteer activities while maintaining strict student-data privacy.

---

## 1. Problem Statement & Motivation

Government schools often manage student attendance, dropout follow-ups, teacher leave, external-duty assignments, and volunteer activities using disconnected paper registers or spreadsheets. This fragmentation makes it difficult to:
- Spot irregular student attendance early enough to intervene.
- Track dropout follow-ups and re-enrolments across multiple academic cycles.
- Monitor whether external duties or teacher leave will leave a school understaffed.
- Coordinate educational volunteers without exposing sensitive individual student records.

Saarthi brings these workflows into a single, role-aware platform with clear audit trails and privacy boundaries.

---

## 2. Project Objectives

- Provide a practical daily attendance workflow for teachers with same-day editing and School Lead-approved historical corrections.
- Surface early-warning attendance alerts (3 consecutive recorded absences or 5 recorded absences in a rolling 30-day window) to prompt follow-up without automatically declaring a student a dropout.
- Support full dropout, follow-up, and re-enrolment lifecycles across multiple cycles while preserving audit history.
- Maintain a live on-site teacher staffing meter against a configurable minimum staffing threshold.
- Enable volunteer activity reporting and calendar coordination while strictly protecting individual student data from volunteer accounts.

---

## 3. Main Features

- **Student Management**: Role-scoped student directory with search, class filtering, and student creation/profile updates.
- **Student Attendance Tracking**: Daily class-wise attendance sheet (`Present`, `Absent`, `Late`, `Excused`) with live summary counts, same-day edits, and School Lead approval for historical corrections.
- **Dropout Alerts & Follow-Ups**: Automated absence-alert indicators, structured dropout recording, reason/verification updates with full change history, and follow-up logs.
- **Student Re-Enrolment**: Chronological validation for re-enrolling previously dropped-out students while preserving all historical dropout cycles.
- **Teacher Management & Attendance**: Teacher directory (with School Lead-only Add, Edit, and Soft Deactivate controls), daily teacher attendance grid, and leave recording.
- **Configurable Minimum Staffing Threshold**: School Lead-configurable `minimumStaffingHeadcount` in Settings, driving the live On-Site Teacher Staffing Meter.
- **External Duty Management**: Creation, publishing, cancellation, and teacher assignment for external duties with staffing-conflict warnings and mandatory-reason School Lead overrides.
- **Volunteer Activity Reporting**: Activity submission, editing, review, and shared activity calendar.
- **Role-Based Access Control (RBAC)**: Backend JWT authentication and route-level authorization enforcing Teacher, Authorised School Lead, and Volunteer boundaries.

---

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, TypeScript |
| **Database & ORM** | PostgreSQL, Prisma ORM |
| **Auth & Validation** | JSON Web Tokens (JWT), bcrypt, Zod |

---

## 5. System Architecture

Saarthi follows a decoupled client–server architecture:

1. **Frontend (`frontend/`)**: A React + TypeScript single-page application managed centrally via `SaarthiContext`. Authenticated requests are sent through a typed API client (`frontend/src/lib/api.ts`) using `VITE_API_BASE_URL` and a `Bearer` JWT token.
2. **Backend (`backend/`)**: An Express + TypeScript REST API organized into feature modules (`auth`, `overview`, `students`, `teachers`, `reports`, `settings`). Every protected route validates the JWT (`authenticate`), checks role permissions (`blockVolunteers`, `requireSchoolLead`), and validates request payloads with Zod schemas.
3. **Database (`PostgreSQL` + `Prisma`)**: Normalized relational schema storing schools, users, teacher profiles, students, attendance and audit tables, dropout/follow-up/re-enrolment records, leaves, external duties, and school settings.

---

## 6. User Roles

Saarthi has two primary user categories, with School Lead as an elevated permission on a teacher account:

- **Teacher**: Manages attendance for assigned classes, views permitted student records, logs personal leave, and views personal attendance/duties.
- **Authorised School Lead**: A teacher with elevated school-management permissions—can manage the Teacher Directory (add, edit, deactivate), approve historical attendance corrections, record/update dropouts and re-enrolments, override staffing warnings, and configure school settings.
- **Educational Volunteer**: Accesses aggregate school-level overview metrics, permitted external-duty/activity coordination, and personal activity submissions. Volunteers are strictly blocked from individual student records, profiles, attendance sheets, and teacher management.

---

## 7. Project Folder Structure

```text
Saarthi/
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # Prisma database migrations
│   │   ├── schema.prisma        # PostgreSQL data model
│   │   └── seed.ts              # Idempotent development seed script
│   ├── src/
│   │   ├── config/              # Environment & app configuration
│   │   ├── lib/                 # Prisma client & shared helpers
│   │   ├── middleware/          # Auth, RBAC, validation, error handling
│   │   ├── modules/             # Feature modules (auth, overview, students, teachers, reports, settings)
│   │   ├── types/               # Shared backend TypeScript types
│   │   ├── utils/               # Date, asyncRoute, and Prisma error helpers
│   │   ├── app.ts               # Express app setup
│   │   └── server.ts            # HTTP server entrypoint
│   ├── .env.example             # Backend environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/          # Layout, UI primitives, students, teachers, reports, settings
│   │   ├── context/             # SaarthiContext & useSaarthi hook
│   │   ├── data/                # Reference/demo datasets
│   │   ├── lib/                 # Typed API client & domain calculations
│   │   ├── types/               # Frontend TypeScript interfaces
│   │   ├── App.tsx              # Application root & auth gate
│   │   └── index.css            # Global styles & Sage/Warm Ivory design tokens
│   ├── .env.example             # Frontend environment template
│   └── package.json
├── specs/                       # Feature specifications, plans, and task checklists
└── README.md
```

---

## 8. Installation & Setup (Windows)

### Prerequisites
- **Node.js** (v20+ recommended) and **npm**
- **PostgreSQL** (running locally or accessible via connection string)

### 1. Clone the Repository
```powershell
git clone <repository-url>
cd Saarthi
```

### 2. Install Dependencies
```powershell
cd backend
npm install

cd ..\frontend
npm install
```

---

## 9. Environment Variable Setup

Never commit `.env` files or real credentials. Create local `.env` files from the provided templates:

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and fill in your local values:
- `PORT`: Backend server port (e.g., `5000` to match `frontend/.env.example`, or `4000` if preferred).
- `NODE_ENV`: `development`
- `CORS_ORIGIN`: `http://localhost:5173`
- `DATABASE_URL`: PostgreSQL connection string (e.g., `postgresql://postgres:<password>@localhost:5432/saarthi_dev?schema=public`)
- `JWT_SECRET`: Random secret string of at least 32 characters
- `JWT_EXPIRES_IN`: `8h`
- `SEED_DEV_PASSWORD`: Development-only password (at least 12 characters) used by `prisma/seed.ts`

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
- `VITE_API_BASE_URL`: Backend API base URL (e.g., `http://localhost:5000/api`)

---

## 10. Database Migration & Development Seeding

From the `backend/` directory:

```powershell
# Generate Prisma Client
npm run prisma:generate

# Apply database migrations
npm run prisma:migrate

# Seed development data (requires SEED_DEV_PASSWORD in backend/.env or environment)
npm run prisma:seed
```

---

## 11. Running the Application

Start the backend and frontend in separate terminals:

**Backend (`backend/`):**
```powershell
npm run dev
```

**Frontend (`frontend/`):**
```powershell
npm run dev
```

By default, Vite serves the frontend at `http://localhost:5173`.

---

## 12. Testing & Build Commands

### Completed Static & Build Checks
- **Frontend production build** (`cd frontend && npm run build`): Runs `tsc -b && vite build`.
- **Frontend lint** (`cd frontend && npm run lint`): Runs `oxlint`.
- **Backend typecheck** (`cd backend && npm run typecheck`): Runs `tsc --noEmit -p tsconfig.json`.
- **Backend build** (`cd backend && npm run build`): Compiles TypeScript to `dist/`.

### Pending / Manual Verification
- Automated end-to-end (E2E) browser test suite is not yet configured; interactive multi-role workflows should be verified manually against a running PostgreSQL + backend + frontend instance.

---

## 13. Future Enhancements

- Automated Playwright/Cypress end-to-end test suite covering all role workflows.
- Code-splitting for large frontend chart bundles (e.g., Recharts).
- Exportable PDF/CSV attendance and staffing reports.
- Multi-school district-level aggregation and analytics.

---

## 14. Contributors

## 14. Contributors

- **Rhenupriyaa** – Technical Lead: Frontend, backend integration, database and authentication.
- **Kumari Sakshi** – Research: Problem identification, literature survey and project objectives.
- **Mahek Amber** – Module Development: Student management, attendance and teacher coordination modules.
- **Samruddhi Prakash** – System Design & Testing: System architecture, flowchart, testing and documentation.
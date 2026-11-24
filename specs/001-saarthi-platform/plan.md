# Implementation Plan: Saarthi – School Support & Coordination Platform

**Branch**: `001-saarthi-platform` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

---

## Technical Context

Saarthi is a unified digital platform built for teachers, school administrators, and educational NGO volunteers. This technical plan defines the complete frontend architecture for the client-side prototype.

- **Frontend Core**: React 19.3+, TypeScript 7.0+ (strict mode, bundler resolution), Vite 8.3+.
- **CSS Architecture**: Tailwind CSS v4 (`@tailwindcss/vite`, `@import "tailwindcss";`), custom semantic CSS variables for design tokens.
- **Component Primitives**: Base UI (`@base-ui/react`), Class Variance Authority (`cva`), `cn`. Nova preset / shadcn foundation (extending existing `Button` primitive).
- **Icons**: `lucide-react`.
- **Data Visualization**: `recharts` for attendance and retention summaries.
- **Date Utilities**: `date-fns` for rolling 30-day attendance window calculations and timeline ordering.
- **Mock Data & State Management**: In-memory React Context + LocalStorage-backed state with zero live backend/database or authentication integration. User context switching via a top-level profile switcher reflecting real primary categories: **Teacher** and **Educational Volunteer**, with an elevated **Authorised School Lead** permission toggle on designated teachers.
- **Path Aliases**: `@/` mapped to `./src/*` across Vite and `tsconfig.app.json`.
- **Existing Quality Gate Tooling**:
  - `npm run build` (`tsc -b && vite build`): Installed and working.
  - `npm run lint` (`oxlint`): Installed and working.
  - Zero external uninstalled testing or code analysis packages required.

---

## Constitution Check

All 10 principles of the ratified Saarthi Constitution ([`.specify/memory/constitution.md`](../../.specify/memory/constitution.md)) are satisfied:

1. **User-First Development**: Clear, accessible teacher-centric language; zero technical jargon or developer tools exposed.
2. **Distinctive, Accessible UI**: Approved palette applied via CSS variables: Primary `#2A5A8A`, Accent `#F5A623`, Background `#F9FAFC`, Text `#3E4A5B`, Semantic states (Error `#D9534F`, Success `#5CB85C`, Info `#5BC0DE`). Inter typography hierarchy.
3. **Minimal, Maintainable Code**: Cohesive modular components without single-use over-abstractions.
4. **Strict TypeScript & React**: Strict types with zero `any`. Discriminated unions for attendance, dropout reasons, and activity states.
5. **Reuse of Existing Dependencies**: Base UI primitives, Lucide, Recharts, and Date-fns reused directly. No new packages required.
6. **Zero Bloat & Duplication**: Standard utilities (`cn`) and shared form/table primitives reused across modules.
7. **Responsive & WCAG AA**: Breakpoints for Desktop (≥1200px), Tablet (768–1199px), and Mobile (<768px). Full keyboard navigation and color contrast.
8. **Student Data Privacy**: 100% fictional mock data; volunteers restricted strictly to aggregate school data (no PII rendered anywhere in search, tables, profiles, or reports). Teachers restricted to authorised classes.
9. **Code Review & Quality Gates**: Build (`tsc -b && vite build`) and lint (`oxlint`) checks enforced using currently installed dependencies.
10. **Spec Kit Process**: Driven directly from approved and clarified `spec.md`.

---

## Role & Permission Architecture

The system models the two fundamental real-world user categories:
1. **Teacher**:
   - Access authorized student records for their assigned classes.
   - Mark same-day class attendance.
   - Record student follow-ups.
   - View their own attendance and confirmed external duties.
2. **Educational Volunteer**:
   - Submit external activity announcements.
   - View shared activity calendar and confirmed teacher counts.
   - View high-level aggregate school metrics only.
   - **Strict Privacy Rule**: Voluntarily or accidentally accessing individual student profiles, names, IDs, search results, or record drill-downs is completely blocked across all views and components.
3. **Elevated Permission: Authorised School Lead**:
   - Granted to designated teachers (Headmasters / School Leads).
   - Unlocks school-wide student and teacher record management.
   - Permits recording dropout events and re-enrolments.
   - Permits approving historical attendance modifications with audit logging.
   - Confirms teacher assignments to external duties.
   - Configures school-wide minimum staffing thresholds.
   - Records overrides for staffing warnings and scheduling conflicts.

---

## Application Architecture & Folder Structure

```
frontend/src/
├── assets/                  # Fictional school branding and logo assets
├── components/
│   ├── layout/              # Application shell, navigation, header, role switcher
│   │   ├── AppShell.tsx     # Unified layout with sidebar + main workspace
│   │   ├── SidebarNav.tsx   # Role-filtered vertical navigation
│   │   ├── Header.tsx       # School title, user avatar, role switcher, alerts pill
│   │   └── RoleSwitcher.tsx # Toggle active user (Class Teacher, Headmaster, Volunteer)
│   ├── ui/                  # Reusable UI primitives (Base UI / CVA / Tailwind)
│   │   ├── button.tsx       # Existing button primitive
│   │   ├── badge.tsx        # Status badges (risk, attendance, verification)
│   │   ├── card.tsx         # Disciplined content containers
│   │   ├── dialog.tsx       # Modal dialogs for dropout, override, and follow-up
│   │   ├── input.tsx        # Accessible labeled inputs
│   │   ├── select.tsx       # Accessible dropdown selects
│   │   ├── table.tsx        # Data tables with responsive horizontal scroll
│   │   └── tabs.tsx         # Tab navigation for sub-views
│   ├── common/              # Shared domain widgets
│   │   ├── StatWidget.tsx   # Key metrics (headcount, alerts, active dropouts)
│   │   ├── AlertBanner.tsx  # Staffing warnings, conflict alerts, irregular absence
│   │   └── OverrideModal.tsx# Form requiring recorded reason to bypass warning
│   ├── students/            # Module 1 components
│   │   ├── StudentList.tsx  # Directory, search, class/risk filtering (class-authorised)
│   │   ├── StudentProfile.tsx # Full profile with chronological multi-cycle history
│   │   ├── AttendanceSheet.tsx # Class roster marking (same-day edit vs lead approval)
│   │   ├── DropoutDialog.tsx # Record dropout event with mandatory reason category
│   │   ├── FollowUpQueue.tsx # Pending school-wide and student follow-ups
│   │   └── ReEnrolmentDialog.tsx # Record re-enrolment preserving prior history
│   ├── teachers/            # Module 2 components
│   │   ├── TeacherList.tsx  # Directory and current availability badge
│   │   ├── TeacherAttendanceSheet.tsx # Daily attendance recording
│   │   ├── ExternalActivityList.tsx   # Submitted activities and volunteer submissions
│   │   ├── AssignmentConfirmation.tsx # Headcount calculation + override workflow (Lead only)
│   │   └── ActivityCalendar.tsx       # Unified timeline of confirmed activities
│   ├── reports/             # Unified analytics and reporting
│   │   ├── StudentReports.tsx # Retention trends, absence clusters (Role-restricted)
│   │   └── TeacherReports.tsx # Headcount trends, external duties, leave logs
│   └── settings/            # School settings (Lead only)
│       └── SettingsView.tsx # Staffing threshold & absence threshold config
├── context/                 # Centralized state management
│   ├── SaarthiContext.tsx   # App state provider combining student & teacher modules
│   ├── useSaarthi.ts        # Custom hook for consuming store
│   └── types.ts             # State actions and context shape
├── data/                    # Realistic fictional mock data
│   ├── mockStudents.ts      # 25+ fictional students across classes 6-10
│   ├── mockTeachers.ts      # 10+ fictional teachers with subjects & availability
│   ├── mockActivities.ts    # Submitted & confirmed external NGO activities
│   └── mockSettings.ts      # Default threshold configurations
├── types/                   # Domain TypeScript models
│   ├── student.ts           # Student, Attendance, Dropout, FollowUp, ReEnrolment
│   ├── teacher.ts           # Teacher, TeacherAttendance, Leave, Activity, Assignment
│   └── common.ts            # PrimaryUserCategory, UserContext, AuditLog, SchoolSettings
└── lib/
    ├── utils.ts             # Tailwind class merger (cn)
    └── calculations.ts      # Attendance absence rolling window & headcount calculation
```

---

## State Management & Architecture Approach

To avoid external state management libraries (Redux/Zustand), state is managed via a clean, localized **React Context + useReducer pattern** (`SaarthiContext`) with optional `localStorage` persistence:

1. **Entities Stored**:
   - `currentUser`: `{ id, name, category: 'teacher' | 'volunteer', isAuthorisedSchoolLead: boolean, assignedClasses: string[] }`.
   - `students`: Array of student records including nested chronological event logs.
   - `studentAttendance`: Record of daily attendance by date and student ID.
   - `teachers`: Array of teacher profiles.
   - `teacherAttendance`: Daily teacher records.
   - `activities`: List of external activity announcements.
   - `assignments`: Teacher-to-activity assignments with override reasons.
   - `settings`: On-site staffing threshold headcount (default: `5`), irregular absence threshold (default: 3 consecutive or 5 in 30 days).

2. **Calculation Helpers (`calculations.ts`)**:
   - `calculateStudentAbsenceAlert(studentId, attendanceHistory, settings)`: Computes consecutive and rolling 30-day absences. Returns boolean + count.
   - `calculateTeacherAvailability(date, teachers, attendance, assignments, leaves)`: Computes on-site headcount, external duty count, leave count, and whether staffing is below threshold.
   - `detectTeacherConflict(teacherId, activityStartDate, activityEndDate, existingAssignments)`: Checks for date overlaps across confirmed duties.

3. **Role-Based Visibility Guard**:
   - Volunteers navigating to student routes are automatically redirected to `Overview` or `Activities`, and student data rendering is suppressed at the component root.
   - Teachers only see classes listed in their `assignedClasses` array, unless they possess the elevated `isAuthorisedSchoolLead` permission.

---

## Logical Implementation Stages & Dependencies

### Stage 1: Foundation, Design Tokens & Domain Types
- Define complete TypeScript types (`types/student.ts`, `types/teacher.ts`, `types/common.ts`), including `PrimaryUserCategory` and `UserContext`.
- Setup Saarthi CSS custom properties in `src/index.css` for approved colors and Inter typography.
- Populate comprehensive fictional mock datasets (`mockStudents.ts`, `mockTeachers.ts`, `mockActivities.ts`).
- Build calculation utilities (`lib/calculations.ts`) for absence detection and on-site teacher headcount.

### Stage 2: Application Shell, UI Primitives & Role Switcher
- Build `AppShell`, `SidebarNav`, `Header`, and `RoleSwitcher` (Class Teacher, Headmaster with elevated permissions, Volunteer).
- Build shared UI primitives (`Card`, `Badge`, `Dialog`, `Table`, `Input`, `Select`).
- Implement navigation routing with strict role-based permission filters.
- Implement permission guards ensuring volunteers never access individual student data.

### Stage 3: Module 1 – Student Support & Dropout Prevention
- Student Directory: Search, class filtering, and class-level teacher authorization filters.
- Attendance Marking: Class attendance grid with same-day editing and lead approval badges for past edits.
- Irregular Attendance Detection: Badge students crossing the 3 consecutive / 5 rolling day threshold.
- Student Profile & Chronological History: Unified timeline displaying attendance highlights, dropout records, reason audit logs, follow-up history, and re-enrolment cycles.
- Modals: Record Dropout (mandatory reason category), Record Follow-up, Update Dropout Reason (with audit log), Record Re-enrolment.

### Stage 4: Module 2 – Teacher Attendance & External Duty Coordination
- Teacher Directory: Profile cards with live on-site availability badge.
- Daily Teacher Attendance & Leave Logging.
- External Activity Management: Volunteer submission form and listing.
- Assignment Confirmation Workflow: Headcount calculation, staffing warning dialog, conflict detection, mandatory override reason logging (Authorised School Lead only).
- Shared Activity Calendar: Timeline of confirmed assignments accessible to all roles.

### Stage 5: Unified Overview Dashboard & Reports
- Unified Dashboard: On-site teacher headcount meter, irregular-attendance alert list, active dropout count, upcoming NGO activities.
- Volunteer Dashboard View: Aggregate school metrics only (zero student PII).
- Student Reports: Dropout reason distribution (Recharts), attendance trends, re-enrolment rates (restricted to authorized teachers and lead).
- Teacher Reports: Staffing capacity trends, duty frequencies, leave summaries.
- Settings Screen: Headmaster screen to adjust minimum staffing headcount and absence alert thresholds.

### Stage 6: Quality Audit, Accessibility & Build Verification
- Keyboard navigation review: Tab order, focus rings, ARIA labels on all modal triggers and tables.
- Mobile responsiveness review: Down to 360px viewport.
- Run `code-review` checks: zero PII, zero TypeScript errors (`tsc -b`), zero build errors (`vite build`), and clean lint (`oxlint`).

---

## Design Artifacts Generated

- Data Model: [`data-model.md`](./data-model.md)
- Contracts / Interface Schemas: [`contracts/ui-contracts.md`](./contracts/ui-contracts.md)
- Quickstart / Verification Guide: [`quickstart.md`](./quickstart.md)

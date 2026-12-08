# Tasks: Saarthi – School Support & Coordination Platform

**Input**: Design documents from `specs/001-saarthi-platform/` (`spec.md`, `plan.md`, `data-model.md`, `contracts/ui-contracts.md`, `quickstart.md`, `.specify/memory/constitution.md`)

**Prerequisites**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Base UI + Lucide + Recharts + Date-fns. No backend, database, or live auth.

**Organization**: Tasks are grouped by phase and user story to enable incremental implementation and independent verification.

---

## Phase 1: Setup & Design System Tokens (Stage 1 Foundation)

**Purpose**: Configure domain types, design tokens in Tailwind CSS v4, and math/calculation utilities.

- [ ] T001 [P] Define core types, user roles, and student domain models in `frontend/src/types/student.ts` (cites `data-model.md` `Student`, `StudentAttendanceEntry`, `DropoutRecord`, `ReasonAuditEntry`, `FollowUpRecord`, `ReEnrolmentRecord`)
- [ ] T002 [P] Define teacher, leave, activity, and assignment domain models in `frontend/src/types/teacher.ts` (cites `data-model.md` `Teacher`, `TeacherAttendanceEntry`, `LeaveRecord`, `ExternalActivity`, `TeacherAssignment`)
- [ ] T003 [P] Define user context, settings, and metric calculation models in `frontend/src/types/common.ts` (cites `data-model.md` `PrimaryUserCategory`, `UserContext`, `SchoolSettings`, `StaffingCalculation`)
- [ ] T004 [P] Configure Saarthi design system color tokens and typography variables in `frontend/src/index.css` per Constitution Principle II (Primary `#2A5A8A`, Accent `#F5A623`, Background `#F9FAFC`, Text `#3E4A5B`, Semantic colors)
- [ ] T005 [P] Implement calculation utilities for rolling absence detection and on-site teacher headcount in `frontend/src/lib/calculations.ts` (cites `spec.md` FR-022, FR-120, FR-121)

---

## Phase 2: Foundational (State Management, Shell & UI Primitives - Stage 1 & 2)

**Purpose**: Core application infrastructure, mock datasets, context reducer, and base UI primitives that block all user stories.

- [ ] T006 [P] Create realistic fictional mock data for students across classes 6-10 in `frontend/src/data/mockStudents.ts` (cites `spec.md` FR-010, Constitution Principle VIII)
- [ ] T007 [P] Create realistic fictional mock data for teachers, leaves, and subjects in `frontend/src/data/mockTeachers.ts` (cites `spec.md` FR-060, FR-080)
- [ ] T008 [P] Create realistic fictional mock data for NGO external activities in `frontend/src/data/mockActivities.ts` (cites `spec.md` FR-090)
- [ ] T009 [P] Create default school staffing and absence threshold configurations in `frontend/src/data/mockSettings.ts` (cites `spec.md` FR-121)
- [ ] T010 [P] Implement reusable Base UI / Tailwind primitives (`Badge`, `Card`, `Dialog`, `Table`, `Input`, `Select`) in `frontend/src/components/ui/`
- [x] T011 Implement `SaarthiContext` and `useSaarthi` hook with full reducer logic for student, attendance, dropout, teacher, activity, and assignment actions in `frontend/src/context/SaarthiContext.tsx`
- [x] T012 Implement header with user profile selector (Teacher, Headmaster/Lead, Volunteer) in `frontend/src/components/layout/Header.tsx`
- [x] T013 Implement role-filtered navigation sidebar in `frontend/src/components/layout/SidebarNav.tsx` (cites `spec.md` FR-130, FR-132)
- [x] T014 Assemble unified application layout shell with responsive mobile toggle in `frontend/src/components/layout/AppShell.tsx`
- [x] T015 Verify build (`tsc -b && vite build`) and lint (`oxlint`) passes for foundation in `frontend/`

**Checkpoint**: Core foundation and shell complete. User stories can now be implemented incrementally.

---

## Phase 3: User Story 1 - Daily Student Attendance & Irregular Alert (Priority: P1) 🎯 MVP

**Goal**: Class teachers mark daily student attendance for authorised classes. System alerts on 3 consecutive or 5 total absences in 30 days without classifying student as dropped out. Class teachers can edit on the same day; historical edits require School Lead approval.

**Independent Test**: Mark attendance across several days, verify same-day edit vs past-date lock, and confirm irregular-attendance badge triggers on threshold without changing student status to dropped out (`quickstart.md` Scenario 1).

- [x] T016 [US1] Create class selection and date-picker roster header in `frontend/src/components/students/AttendanceHeader.tsx` (cites `spec.md` FR-020)
- [x] T017 [US1] Implement interactive student attendance sheet table with Present/Absent/Late/Excused radio buttons in `frontend/src/components/students/AttendanceSheet.tsx` (cites `data-model.md` `StudentAttendanceEntry.status`, `spec.md` FR-020)
- [x] T018 [US1] Implement same-day edit detection vs historical lead-approval gate and audit logging in `frontend/src/components/students/AttendanceSheet.tsx` (cites `spec.md` FR-024)
- [x] T019 [US1] Implement student directory table and search/filtering with class-level teacher authorization check in `frontend/src/components/students/StudentList.tsx` (cites `spec.md` FR-010, FR-011)
- [x] T020 [US1] Implement irregular attendance warning badge rendering on student cards and directory in `frontend/src/components/students/IrregularAttendanceBadge.tsx` (cites `spec.md` FR-022, FR-023)
- [x] T021 [US1] Connect attendance routes and state in `frontend/src/App.tsx` and run verification check (`tsc -b && vite build`)

**Checkpoint**: User Story 1 is fully functional and independently testable. Class teachers can mark attendance and see irregular absence alerts.

---

## Phase 4: User Story 2 - Dropout Tracking, Reason Auditing & Re-Enrolment (Priority: P1)

**Goal**: Authorised School Leads record dropout events with mandatory reason categories, assign and log follow-ups, update reasons with complete audit trails, and record re-enrolments preserving all chronological history.

**Independent Test**: Record a dropout for an enrolled student, update the reason category verifying the audit entry, log a follow-up action, and record a re-enrolment verifying that previous dropout records remain intact (`quickstart.md` Scenario 2).

- [x] T022 [US2] Implement Record Dropout modal with mandatory reason category and verification status dropdowns in `frontend/src/components/students/DropoutDialog.tsx` (cites `data-model.md` `DropoutRecord.reasonCategory`, `DropoutRecord.verificationStatus`, `spec.md` FR-030, FR-031, FR-032, FR-033)
- [x] T023 [US2] Implement Update Dropout Reason & Verification modal with change notes and previous value capture in `frontend/src/components/students/UpdateDropoutReasonDialog.tsx` (cites `data-model.md` `ReasonAuditEntry`, `spec.md` FR-034)
- [x] T024 [US2] Implement Record Follow-up modal with responsible staff and action/outcome fields in `frontend/src/components/students/FollowUpDialog.tsx` (cites `data-model.md` `FollowUpRecord`, `spec.md` FR-040, FR-041)
- [x] T025 [US2] Implement school-wide pending follow-up queue list in `frontend/src/components/students/FollowUpQueue.tsx` (cites `spec.md` FR-043)
- [x] T026 [US2] Implement Record Re-enrolment modal with chronological date validation in `frontend/src/components/students/ReEnrolmentDialog.tsx` (cites `data-model.md` `ReEnrolmentRecord`, `spec.md` FR-050, FR-051)
- [x] T027 [US2] Implement comprehensive Student Profile view displaying unified chronological timeline of attendance highlights, dropout cycles, reason audit entries, follow-ups, and re-enrolments in `frontend/src/components/students/StudentProfile.tsx` (cites `spec.md` FR-012, FR-042, FR-052, FR-053, SC-004)
- [x] T028 [US2] Verify build and lint for student dropout & re-enrolment workflows (`tsc -b && vite build`)

**Checkpoint**: User Stories 1 and 2 work seamlessly together. Full student welfare lifecycle is operational.

---

## Phase 5: User Story 3 - Teacher Attendance, Staffing Warnings & Override (Priority: P2)

**Goal**: School Leads track daily teacher presence and review NGO activity announcements. System calculates on-site headcount against threshold, warns if threshold breached or duties conflict, and requires recorded override reasons to confirm.

**Independent Test**: View daily teacher attendance, select teachers for an external duty that drops headcount below minimum, verify staffing warning dialog triggers, and confirm assignment by entering a recorded override reason (`quickstart.md` Scenario 3).

- [x] T029 [US3] Implement Teacher Directory listing teachers, subjects, and current on-site availability badges in `frontend/src/components/teachers/TeacherList.tsx` (cites `spec.md` FR-060, FR-061)
- [x] T030 [US3] Implement Daily Teacher Attendance grid with Present, External Duty, On Leave, Absent statuses in `frontend/src/components/teachers/TeacherAttendanceSheet.tsx` (cites `spec.md` FR-070, FR-071, FR-072)
- [x] T031 [US3] Implement Teacher Leave logging modal in `frontend/src/components/teachers/LeaveDialog.tsx` (cites `data-model.md` `LeaveRecord`, `spec.md` FR-080, FR-081)
- [x] T032 [US3] Implement on-site teacher headcount calculator widget displaying current available staff vs minimum threshold in `frontend/src/components/teachers/StaffingMeter.tsx` (cites `spec.md` FR-120, FR-121)
- [x] T033 [US3] Implement assignment confirmation modal with live headcount recalculation, staffing warning, scheduling conflict detection, and mandatory override reason prompt in `frontend/src/components/teachers/AssignmentConfirmation.tsx` (cites `data-model.md` `TeacherAssignment`, `spec.md` FR-100, FR-101, FR-102, FR-103, FR-104, FR-105, FR-106)
- [x] T034 [US3] Verify build and lint for teacher attendance & assignment confirmation workflows (`tsc -b && vite build`)

**Checkpoint**: Teacher attendance and duty coordination are fully operational with active staffing safety guards.

---

## Phase 6: User Story 4 - Volunteer Activity Submission & Privacy Boundary (Priority: P2)

**Goal**: Educational Volunteers submit external activity announcements, view confirmed assignments, and access aggregate school statistics only. Strictly enforce that zero individual student PII is exposed to volunteers.

**Independent Test**: Log in as Volunteer, submit an external activity, verify activity appears as "Submitted", confirm inability to assign teachers, and verify student directory and individual profiles are completely inaccessible (`quickstart.md` Scenario 4).

- [x] T035 [US4] Implement Volunteer external activity announcement submission form in `frontend/src/components/teachers/ActivitySubmissionDialog.tsx` (cites `data-model.md` `ExternalActivity`, `spec.md` FR-090, FR-091, FR-092)
- [x] T036 [US4] Implement external activities list view with status filters (Submitted / Confirmed) and view-only permissions for volunteers in `frontend/src/components/teachers/ExternalActivityList.tsx` (cites `spec.md` FR-091, FR-100)
- [x] T037 [US4] Implement strict privacy guard: suppress individual student routes, searches, and components when current user is a volunteer in `frontend/src/components/layout/AppShell.tsx` and `frontend/src/components/students/StudentList.tsx` (cites `spec.md` FR-004, SC-007, Constitution Principle VIII)
- [x] T038 [US4] Verify build and lint for volunteer submission & privacy protection (`tsc -b && vite build`)

**Checkpoint**: Volunteers can coordinate initiatives while student privacy is completely safeguarded.

---

## Phase 7: User Story 5 - Shared Activity Calendar & Personal Attendance (Priority: P3)

**Goal**: Teachers view the shared calendar of confirmed external duties, their own assignment schedules, and personal attendance history.

**Independent Test**: Check the calendar view as a teacher, filter by month/status, and verify confirmed assignments appear with teacher rosters.

- [x] T039 [US5] Implement interactive shared activity calendar displaying confirmed activities, dates, locations, and confirmed teachers in `frontend/src/components/teachers/ActivityCalendar.tsx` (cites `spec.md` FR-110, FR-111)
- [x] T040 [US5] Implement personal attendance and assigned duties summary tab on teacher view in `frontend/src/components/teachers/TeacherProfile.tsx` (cites `spec.md` FR-003, FR-071)
- [x] T041 [US5] Verify build and lint for calendar and teacher personal views (`tsc -b && vite build`)

**Checkpoint**: Shared calendar and teacher schedule transparency active.

---

## Phase 8: User Story 6 - Unified Overview Dashboard, Reports & Settings (Priority: P3)

**Goal**: Provide a unified dashboard displaying student welfare and teacher availability at a glance. Deliver student and teacher analytical reports, and a settings view to configure staffing and absence thresholds.

**Independent Test**: Open the dashboard across all three roles, verify that lead sees full metrics and alerts, volunteer sees only aggregates, reports filter correctly by date range, and changing settings updates the headcount threshold.

- [x] T042 [US6] Implement Unified Overview Dashboard with on-site teacher headcount meter, irregular attendance alert feed, active dropouts, and upcoming activities in `frontend/src/components/dashboard/OverviewDashboard.tsx` (cites `spec.md` FR-131, SC-002)
- [x] T043 [US6] Implement Volunteer aggregate metrics dashboard view (total students, overall attendance %, active initiatives, no PII) in `frontend/src/components/dashboard/VolunteerOverview.tsx` (cites `spec.md` FR-004, FR-131)
- [x] T044 [US6] Implement Student Analytics Reports with dropout reason distribution (Recharts bar/pie) and attendance trends in `frontend/src/components/reports/StudentReports.tsx` (cites `spec.md` FR-140, FR-142, FR-143)
- [x] T045 [US6] Implement Teacher Availability Reports with duty frequencies and leave summaries in `frontend/src/components/reports/TeacherReports.tsx` (cites `spec.md` FR-141, FR-142)
- [x] T046 [US6] Implement School Settings view allowing Authorised School Lead to configure minimum on-site headcount and absence alert parameters in `frontend/src/components/settings/SettingsView.tsx` (cites `spec.md` FR-007, FR-121)
- [x] T047 [US6] Integrate all views and route switching in `frontend/src/App.tsx` and verify build (`tsc -b && vite build`)

**Checkpoint**: Complete unified platform with dashboard, reports, and settings operational.

---

## Phase 9: Polish, Accessibility Audit & Verification (Stage 6)

**Purpose**: Accessibility checks (WCAG AA), responsive layout verification across mobile/tablet/desktop, and final quality gates.

- [x] T048 [P] Perform accessibility audit ensuring logical tab order, visible focus rings, and explicit `aria-label`s on all buttons and modals in `frontend/src/components/` (cites Constitution Principle VII, SC-009, SC-010)
- [x] T049 [P] Perform responsive layout audit verifying zero content clipping on viewports down to 360px in `frontend/src/components/layout/` (cites `spec.md` SC-008)
- [x] T050 [P] Audit mock data and codebase ensuring strictly zero real PII or secrets exist (cites Constitution Principle VIII, SC-011)
- [ ] T051 Run full validation check against `quickstart.md` scenarios 1 through 4
- [x] T052 Execute production build (`cmd /c "cd frontend && npm run build"`) and linting (`cmd /c "cd frontend && npm run lint"`) to verify zero errors

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)**: No dependencies — can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 — BLOCKS all user story phases.
- **Phase 3 (User Story 1 - Attendance & Irregular Alert)**: Depends on Phase 2. MVP milestone.
- **Phase 4 (User Story 2 - Dropout Tracking & Re-enrolment)**: Depends on Phase 2. Integrates with US1 student directory.
- **Phase 5 (User Story 3 - Teacher Attendance & Staffing Warnings)**: Depends on Phase 2. Module 2 milestone.
- **Phase 6 (User Story 4 - Volunteer Submissions & Privacy)**: Depends on Phase 5.
- **Phase 7 (User Story 5 - Shared Calendar)**: Depends on Phase 5 and Phase 6.
- **Phase 8 (User Story 6 - Unified Dashboard & Reports)**: Depends on Phases 3, 4, 5, 6.
- **Phase 9 (Polish & Quality Gates)**: Depends on all prior phases.

### Parallel Opportunities
- In Phase 1: T001, T002, T003, T004, T005 can all execute in parallel.
- In Phase 2: T006, T007, T008, T009, T010 can execute in parallel.
- User Story 1 (Phase 3) and User Story 3 (Phase 5) touch different module directories (`components/students/` vs `components/teachers/`) and can execute in parallel once Phase 2 is complete.
- In Phase 9: T048, T049, T050 can run in parallel.

---

## MVP Scope Recommendation

- **Recommended MVP**: **Phase 1 + Phase 2 + Phase 3 (User Story 1)**.
- **Delivers**: Application shell, role switching, student directory, class attendance marking, same-day edit controls, and the irregular-attendance detection alert. Fully demonstrates the teacher-centric design system and primary daily classroom workflow.

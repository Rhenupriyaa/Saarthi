# Feature Specification: Saarthi – School Support & Coordination Platform

**Feature Branch**: `001-saarthi-platform`

**Created**: 2026-11-24

**Last Updated**: 2026-11-24

**Status**: Clarified

---

## Overview

Saarthi is a unified digital platform built for teachers, school staff, and educational volunteers working in government schools and NGO settings. It consolidates two critical operational areas into a single application:

**Module 1 — Student Support & Retention**: Track student attendance, identify irregular patterns, record dropout events with contextual reasons, manage follow-ups, and document re-enrolment.

**Module 2 — Teacher Attendance & External-Duty Coordination**: Track daily teacher availability, manage leave, receive activity announcements from NGOs and volunteers, confirm teacher assignments, and warn schools when available staffing falls below a configured threshold.

Both modules share one application shell, one navigation structure, and one unified dashboard. They are not two separate applications.

---

## Clarifications

### Session 2026-11-24

- **Q1 (Irregular Attendance Alert Trigger)**: An alert is triggered when a student accumulates **3 consecutive recorded absences OR 5 total recorded absences within a rolling 30-day period**. The system does not classify absences as excused or unexcused unless explicitly supported in attendance data. These thresholds are user-configurable in settings (not hardcoded government policy). Alerts prompt teacher follow-up and MUST NEVER automatically classify or declare a student as dropped out.
- **Q2 (Minimum Staffing Threshold)**: Configured as an **absolute headcount of minimum on-site teachers** (e.g., minimum 5 teachers present), configurable by the Authorised School Lead in Settings.
- **Q3 (Attendance Modification Permissions)**: Class teachers are permitted to edit attendance records for their class on the **same calendar day**. Any historical attendance modification (past dates) strictly requires Authorised School Lead approval. All modifications maintain an edit history with user ID and timestamp.
- **Q4 (Volunteer Student Access)**: Educational Volunteers may access **aggregated school-level statistics only** (e.g., total enrolled count, overall attendance rate, school-level retention trends). The system strictly forbids exposing individual student names, IDs, profiles, identifiable records, or individual-level drill-downs to volunteer accounts.
- **Q5 (Conflicting Teacher Assignment Handling)**: When an external activity assignment overlaps with another confirmed activity for the same teacher, the system displays a **prominent scheduling conflict warning**. Only an Authorised School Lead may override the conflict, and a recorded override reason is strictly required.
- **Q6 (Dropout Reason & Verification Mutability)**: Dropout reasons and verification statuses **may be updated as new information emerges** (e.g., following home visits). The system preserves a complete chronological history of changes, recording previous value, updated value, editor identity, and timestamp.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Teacher marks daily student attendance (Priority: P1)

A class teacher opens Saarthi each morning, navigates to their class attendance screen, and marks each student as Present, Absent, or another relevant status. The system saves the records. If a student reaches 3 consecutive absences or 5 total absences in a rolling 30-day window, the system flags that student and surfaces an alert for authorised school staff to prompt a follow-up.

**Why this priority**: Daily attendance marking is the entry point for all student-support workflows. Without accurate attendance records, dropout detection, follow-ups, and reports have no foundation.

**Independent Test**: Can be fully tested by marking a class roster across several days, verifying records save correctly, and confirming that an alert appears for a student reaching 3 consecutive or 5 total absences in 30 days without automatically declaring them dropped out.

**Acceptance Scenarios**:

1. **Given** a teacher is logged in and viewing their class roster, **When** they mark each student's status and confirm, **Then** attendance records are saved for that date and each student's history is updated.
2. **Given** a student accumulates 3 consecutive recorded absences OR 5 total absences within a rolling 30-day window, **When** viewing the student's profile or the alert panel, **Then** the student is flagged with an irregular-attendance alert prompting follow-up, and the student's enrolment status remains active (never automatically set to Dropped Out).
3. **Given** attendance has been recorded for today, **When** the class teacher edits an entry on the same calendar day, **Then** the change is saved and logged in the edit history.
4. **Given** attendance was recorded for a past date, **When** a regular teacher attempts to modify it, **Then** the system requires Authorised School Lead approval and logs the modification with user identity and timestamp.

---

### User Story 2 — Authorised school lead records a dropout and assigns a follow-up (Priority: P1)

The school lead navigates to a flagged student's profile, records a dropout event (date and reason category), assigns a staff member to follow up, and later records the outcome of the follow-up. If new facts emerge (e.g., after a home visit), the school lead updates the reason category or verification status, preserving the change history. If the student returns, the lead records a re-enrolment event while preserving all prior dropout history.

**Why this priority**: Dropout tracking, verification, and follow-up management are the core welfare functions of Saarthi.

**Independent Test**: Can be fully tested by recording a dropout for a fictitious student, updating the reason with an audit trail, assigning a follow-up, recording an outcome, re-enrolling the student, and verifying the full event history remains intact and in correct chronological order.

**Acceptance Scenarios**:

1. **Given** a student is enrolled, **When** the school lead records a dropout with a date and reason category, **Then** the student's status changes to Dropped Out and the dropout event is appended to their history.
2. **Given** a dropout has been recorded with initial status "Reported / Unknown", **When** the school lead later updates the reason or verification status to "Verified / Financial difficulties", **Then** the new status is active and the previous status, date, and user are preserved in the change log.
3. **Given** a dropout has been recorded, **When** the school lead assigns a follow-up with a date, responsible staff member, and action, **Then** the follow-up appears in the student's follow-up history and in the school's follow-up queue.
4. **Given** a follow-up exists, **When** the responsible staff member records an outcome, **Then** the follow-up is marked complete and the outcome is preserved.
5. **Given** a student who previously dropped out returns, **When** the school lead records a re-enrolment date, **Then** the student's status becomes Enrolled again, the original dropout event is not overwritten, and both events appear in chronological history.
6. **Given** a student has dropped out and re-enrolled more than once, **When** viewing their history, **Then** all dropout and re-enrolment cycles appear in full chronological order with no data loss.

---

### User Story 3 — School lead reviews teacher availability and responds to an NGO activity announcement (Priority: P2)

An NGO volunteer submits an external-activity announcement listing the activity details and requesting teacher participation. The school lead reviews the announcement, selects which teachers from their school will participate, confirms the assignment, and views how many teachers remain available on-site. If confirming the assignment brings on-site teachers below the configured minimum headcount, or if a teacher has an overlapping duty, the system warns the lead. The lead may still confirm the assignment by providing a recorded reason for the override.

**Why this priority**: Teacher assignment coordination directly affects whether students are supervised during the school day. This story delivers the central safety function of Module 2.

**Independent Test**: Can be fully tested by submitting a volunteer-submitted activity, assigning teachers from a school with a configured staffing threshold, verifying the warning appears when the threshold is breached or an assignment overlaps, and confirming that a recorded override allows the assignment to proceed.

**Acceptance Scenarios**:

1. **Given** a volunteer submits an activity announcement, **When** the school lead views the activities list, **Then** the announcement appears with status "Submitted" and no teachers are yet assigned from the school.
2. **Given** the school lead selects teachers for an activity, **When** the resulting available teacher headcount remains at or above the configured absolute minimum threshold, **Then** the assignment can be confirmed without a staffing warning.
3. **Given** the school lead selects teachers for an activity, **When** the resulting available teacher headcount falls below the configured minimum threshold, **Then** the system displays a staffing warning before confirmation is permitted.
4. **Given** a teacher is already confirmed for another activity on the same date, **When** the school lead attempts to assign them, **Then** the system surfaces an overlapping assignment warning.
5. **Given** a staffing warning or conflict warning is displayed, **When** the school lead enters a reason and confirms the override, **Then** the assignment is confirmed, the override reason is recorded, and the warning note is attached to the assignment.
6. **Given** a confirmed assignment, **When** any user views the activity calendar, **Then** the activity shows the confirmed teacher list, assignment status, and relevant details.

---

### User Story 4 — Volunteer submits an external activity and views school-level aggregate impact (Priority: P2)

An educational volunteer logs in, submits an activity announcement with title, organising institution, purpose, location, and dates, and views the confirmed teacher assignments once a school lead has approved them. The volunteer can view high-level school retention statistics (e.g., total enrolled, aggregate attendance percentage), but cannot view individual student records or confirm teacher assignments.

**Why this priority**: Volunteers are the external partners who initiate activities. Their workflow must be clear and correctly bounded so that student privacy is protected and only authorised school staff confirm school commitments.

**Independent Test**: Can be fully tested by logging in as a volunteer, submitting an activity, verifying it appears in the pending list, viewing aggregate school metrics, and verifying that individual student names and drill-downs are inaccessible.

**Acceptance Scenarios**:

1. **Given** a volunteer is logged in, **When** they submit an activity announcement with all required fields, **Then** the activity appears with status "Submitted" and is visible to school leads.
2. **Given** a submitted activity, **When** the volunteer attempts to confirm teacher assignments from their account, **Then** the system prevents the action and displays an appropriate explanation.
3. **Given** a volunteer is on the overview dashboard or reports, **When** viewing student data, **Then** they see only high-level aggregate metrics (total enrolled, school-wide attendance percentage); individual student names, profiles, IDs, and records are completely inaccessible.

---

### User Story 5 — Teacher views the shared activity calendar and their attendance record (Priority: P3)

A teacher logs in and views the activity calendar showing upcoming external activities, their own confirmed assignments, and assigned colleagues. The teacher also views their personal attendance history including leave records.

**Why this priority**: Transparency around assignments and schedules helps teachers plan and reduces confusion about who is at school on a given day.

**Independent Test**: Can be fully tested by confirming a teacher assignment and verifying the assignment appears on the calendar visible to that teacher, and that their attendance history reflects recorded statuses correctly.

**Acceptance Scenarios**:

1. **Given** a teacher is logged in, **When** they view the activity calendar, **Then** they see upcoming confirmed activities with dates, locations, and confirmed teacher lists.
2. **Given** a teacher has attendance and leave records, **When** they view their attendance history, **Then** all recorded statuses appear in chronological order.

---

### User Story 6 — Authorised school lead reviews reports and dashboard overview (Priority: P3)

The school lead opens the overview dashboard to see key metrics at a glance: students enrolled, students with irregular attendance alerts, current dropout count, on-site teacher headcount for today, and upcoming activities. They then navigate to the reports section for detailed breakdowns.

**Why this priority**: Reporting provides the operational intelligence that justifies maintaining accurate records.

**Independent Test**: Can be fully tested by populating mock records and verifying that the dashboard and reports accurately reflect the data with correct totals, statuses, and date ranges.

**Acceptance Scenarios**:

1. **Given** the school lead is on the overview dashboard, **When** the page loads, **Then** they see current-day on-site teacher headcount versus the minimum threshold, flagged irregular-attendance students, and active dropout count without navigating elsewhere.
2. **Given** the school lead navigates to student reports, **When** they apply a date-range filter, **Then** attendance and dropout data updates to reflect the selected period.
3. **Given** the school lead navigates to teacher reports, **When** viewing today's data, **Then** they see total teachers, teachers present, on leave, on external duty, and the minimum staffing status.

---

### Edge Cases

- A student has zero attendance records (newly enrolled): the system must still display the student profile without errors.
- A dropout is recorded with reason "Unknown": the system must accept this without requiring an immediate specific reason.
- A re-enrolment date is entered before the most recent dropout date: the system must reject this as an invalid chronological sequence.
- An activity spans multiple weeks: the teacher availability calculation must account for the full date range, not only the start date.
- All teachers at a school are assigned to an external activity on the same day: the system must still permit a school-lead override with a recorded reason; it must not silently succeed.
- An activity is submitted with a past start date: the system should accept it for record-keeping purposes and display it appropriately.
- A teacher's leave overlaps with a confirmed external assignment: the system must display both records clearly without silent data conflict.
- Two activities are submitted that require the same teacher on overlapping dates: the system must surface a conflict warning requiring a recorded override from the school lead.
- An irregular attendance alert triggers: the student remains in active enrolled status with an alert badge; they are never automatically moved to dropout status.
- A dropout reason is updated three times after subsequent home visits: all three historical versions are preserved with timestamps and user notes.

---

## Requirements *(mandatory)*

### Functional Requirements

#### Permissions & Access

- **FR-001**: The system MUST support three permission levels: Teacher, Authorised School Lead, and Educational Volunteer.
- **FR-002**: The Authorised School Lead permission MUST be assignable to any teacher account; it is an elevated permission, not a separate user type.
- **FR-003**: Teachers MUST NOT have access to other teachers' personal attendance details beyond their own record.
- **FR-004**: Educational Volunteers MAY access aggregate school-level metrics only (e.g., total enrolled, general attendance rate, retention summaries). The system MUST strictly forbid exposing individual student profiles, names, IDs, attendance histories, or identifiable student records to volunteer accounts.
- **FR-005**: Only Authorised School Lead accounts MUST be permitted to confirm teacher assignments to external activities.
- **FR-006**: Only Authorised School Lead accounts MUST be permitted to record dropout and re-enrolment events.
- **FR-007**: Only Authorised School Lead accounts MUST be permitted to configure the minimum staffing threshold.
- **FR-008**: Only Authorised School Lead accounts MUST be permitted to override a staffing warning or assignment conflict, and every override MUST require a recorded reason.

#### Student Directory

- **FR-010**: The system MUST maintain a directory of students with: unique student ID, full name, class, section, and enrolment status.
- **FR-011**: Users MUST be able to search the student directory by name and filter by class, section, and enrolment status.
- **FR-012**: Each student MUST have an individual profile page displaying all their records.

#### Student Attendance

- **FR-020**: The system MUST support recording daily student attendance with statuses: Present, Absent, Late, and Excused Absent.
- **FR-021**: The system MUST maintain a complete attendance history per student.
- **FR-022**: The system MUST trigger an irregular-attendance alert when a student accumulates 3 consecutive recorded absences OR 5 total recorded absences within a rolling 30-day window. The system MUST NOT distinguish between excused or unexcused absences unless explicitly indicated in data. These threshold values MUST be user-configurable in school settings.
- **FR-023**: Irregular-attendance alerts MUST prompt teacher and staff follow-up and MUST NEVER automatically classify or declare a student as dropped out.
- **FR-024**: Class teachers MUST be permitted to edit class attendance on the same calendar day. Historical attendance modifications (past dates) MUST strictly require Authorised School Lead approval. All modifications MUST preserve an edit history including the editor's identity and timestamp.

#### Dropout Tracking

- **FR-030**: The system MUST allow Authorised School Leads to record a dropout event with: dropout date, reason category, and reason verification status.
- **FR-031**: Supported reason categories MUST include: Financial difficulties, Family problems, Child labour or employment, Migration or relocation, Lack of parental support, Health issues, Transport or access difficulties, Early marriage, Academic difficulties, Disengagement or lack of interest, Other, Unknown.
- **FR-032**: Supported reason verification statuses MUST include: Reported, Under follow-up, Verified, Unknown.
- **FR-033**: The system MUST NEVER automatically assign a dropout reason. The reason category MUST always be explicitly selected by an authorised user.
- **FR-034**: Dropout reasons and verification statuses MAY be updated by an Authorised School Lead as new information becomes available (e.g., following home visits). The system MUST preserve a complete history of all changes, including previous value, updated value, editor identity, and timestamp.

#### Follow-up Management

- **FR-040**: The system MUST allow authorised users to record a follow-up with: date, responsible staff member, action taken, and outcome.
- **FR-041**: Follow-up records MUST be attached to the student and to the dropout event or irregular-attendance alert that prompted them.
- **FR-042**: The system MUST maintain a complete follow-up history per student, displayed in chronological order.
- **FR-043**: The system MUST provide a school-wide follow-up queue showing open (incomplete) follow-ups.

#### Re-enrolment

- **FR-050**: The system MUST allow Authorised School Leads to record a re-enrolment event with a re-enrolment date.
- **FR-051**: A re-enrolment date MUST be chronologically after the most recent dropout date for that student; the system MUST reject invalid sequences.
- **FR-052**: Re-enrolment MUST NOT delete, overwrite, or archive any prior dropout or follow-up records.
- **FR-053**: A student MUST be capable of having multiple dropout and re-enrolment cycles with all events preserved in chronological order.

#### Teacher Directory

- **FR-060**: The system MUST maintain a directory of teachers with: unique teacher ID, full name, subject(s), and current availability status.
- **FR-061**: The teacher directory MUST be viewable by all permission levels, subject to the data-access rules in FR-003 and FR-004.

#### Teacher Attendance

- **FR-070**: The system MUST support recording daily teacher attendance with statuses: Present, External Duty, On Leave, Absent, Other.
- **FR-071**: The system MUST maintain a complete teacher attendance history.
- **FR-072**: Teacher attendance records for past dates MUST only be modifiable by Authorised School Lead accounts, with editor ID and timestamp logged.

#### Leave Management

- **FR-080**: The system MUST allow authorised users to record leave for a teacher with: start date, end date, and leave type.
- **FR-081**: Leave records MUST be reflected in the teacher's availability calculation for all affected dates.

#### External Activity Announcements

- **FR-090**: Volunteers and Authorised School Leads MUST be able to submit external activity announcements with: title, organising institution, purpose, location, start date, end date.
- **FR-091**: An announcement MUST have a distinct status of "Submitted" (unconfirmed) until a school lead confirms teacher assignments.
- **FR-092**: Submitting an announcement MUST NOT automatically assign any teachers from any school.

#### Teacher Assignment & Confirmation

- **FR-100**: Only Authorised School Lead accounts MUST be able to confirm which teachers from their school are assigned to an external activity.
- **FR-101**: The system MUST display current teacher availability and on-site headcount before the school lead confirms an assignment.
- **FR-102**: If confirming an assignment would cause on-site teacher headcount to fall below the configured minimum staffing threshold, the system MUST display a staffing warning before allowing confirmation.
- **FR-103**: A staffing warning MUST NOT automatically block the confirmation.
- **FR-104**: An Authorised School Lead MUST be able to confirm the assignment despite a staffing warning by providing a recorded override reason.
- **FR-105**: The override reason MUST be stored alongside the assignment record.
- **FR-106**: If a teacher is assigned to two overlapping external activities, the system MUST display an assignment conflict warning. Only an Authorised School Lead MAY confirm the overlapping assignment by entering a recorded override reason.

#### Shared Activity Calendar

- **FR-110**: The system MUST display a calendar view showing all confirmed activities with: title, dates, location, assigned teachers, and confirmation status.
- **FR-111**: Users MUST be able to filter calendar entries by date range and status.

#### Teacher Availability & Staffing

- **FR-120**: The system MUST calculate and display the number of teachers available on-site at school for any given day, accounting for: external duty assignments, leave records, and absent statuses.
- **FR-121**: The system MUST support a configurable minimum staffing threshold per school, expressed as an absolute headcount of minimum on-site teachers (e.g., minimum 5 teachers present).
- **FR-122**: The staffing warning MUST be visible on the assignment confirmation screen and on the overview dashboard when available teachers are below the threshold.

#### Unified Dashboard & Navigation

- **FR-130**: The application MUST provide a single unified navigation structure with access to: Overview, Students, Student Attendance, Dropout & Re-enrolment, Follow-up Records, Teachers, Teacher Attendance, External Duties, Activity Calendar, Reports, Settings.
- **FR-131**: The overview dashboard MUST display, at minimum: current enrolled student count, students with irregular attendance alerts, current active dropout count, today's on-site teacher headcount versus threshold, and upcoming confirmed activities.
- **FR-132**: Navigation items MUST be contextually restricted based on the user's permission level (e.g., volunteers see only activity coordination, calendar, and aggregate school stats).

#### Reports

- **FR-140**: The system MUST provide student reports covering: total enrolled, attendance patterns, irregular attendance alerts, current dropouts, re-enrolment trends, and follow-up outcomes.
- **FR-141**: The system MUST provide teacher reports covering: total teachers, daily attendance, teachers on leave, teachers on external duty, on-site teacher headcount, staffing warnings, and external activity summaries.
- **FR-142**: Reports MUST support date-range filtering.
- **FR-143**: Charts MUST only be used where they materially improve comprehension over a table or list.

---

### Key Entities

- **Student**: Identified by a unique ID. Has name, class, section, enrolment status, and a chronological history of attendance records, dropout events, follow-ups, and re-enrolment events.
- **Attendance Record (Student)**: Daily record per student. Date, status (Present / Absent / Late / Excused Absent), recorded by, same-day/past edit log, and optional note.
- **Dropout Event**: Attached to a student. Dropout date, reason category, verification status, and an audit log of reason/verification changes (previous value, updated value, changed by, timestamp).
- **Follow-up**: Attached to a student and dropout event (or irregular-attendance alert). Date, responsible staff member, action taken, outcome (open/completed).
- **Re-enrolment Event**: Attached to a student. Re-enrolment date, recorded by. Immutable once created.
- **Teacher**: Identified by a unique ID. Has name, subject(s), school, and current availability status.
- **Attendance Record (Teacher)**: Daily record per teacher. Date, status (Present / External Duty / On Leave / Absent / Other).
- **Leave Record**: Attached to a teacher. Start date, end date, leave type.
- **External Activity**: Title, organising institution, purpose, location, start date, end date, submission status (Submitted / Confirmed).
- **Teacher Assignment**: Links a Teacher to an External Activity. Confirmed by an Authorised School Lead. May carry an override reason for staffing threshold or scheduling conflict.
- **School Settings**: Configurable minimum staffing threshold (absolute count) and configurable irregular-attendance alert thresholds (consecutive/rolling days).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An authorised user can record a complete student dropout event, assign a follow-up, and record a re-enrolment within 3 minutes of opening the relevant student profile.
- **SC-002**: The overview dashboard loads and displays current student and teacher metrics without requiring any additional navigation action.
- **SC-003**: A school lead can review a submitted activity announcement, view available teacher headcount, and confirm or decline teacher assignments in a single continuous workflow without leaving the assignments screen.
- **SC-004**: All student history (attendance, dropout events, reason update audits, follow-ups, re-enrolments) across multiple dropout cycles is displayed in a single chronological view on the student profile — no event from any prior cycle is missing or hidden.
- **SC-005**: A staffing warning is displayed to the school lead before they confirm an assignment that would breach the minimum on-site staffing headcount; the warning cannot be bypassed without a recorded reason.
- **SC-006**: When an assignment conflict exists (overlapping teacher duties), a warning is displayed requiring a recorded override reason from the school lead.
- **SC-007**: When an Educational Volunteer logs in, only aggregate school statistics are accessible; zero individual student profiles, names, or records are reachable or rendered.
- **SC-008**: All reports update correctly when a date-range filter is applied, with no stale data shown.
- **SC-009**: The application is fully usable on mobile devices (screens from 360px wide), with no content clipped, overlapping, or inaccessible.
- **SC-010**: Every interactive element is reachable by keyboard navigation alone, with a visible focus indicator on all focusable elements.
- **SC-011**: No real student or teacher personal data, credentials, or secrets appear anywhere in the codebase, mock data files, or repository history.

---

## Assumptions

- Authentication is simulated in the prototype using local state; a quick role-switcher allows toggling between Teacher, Authorised School Lead, and Educational Volunteer views.
- The prototype uses realistic fictional mock data seeded locally; there is no live database or backend API.
- One school is in scope for the prototype; multi-school administration and cross-school reporting are deferred.
- The minimum staffing threshold is configured as an absolute count (e.g., 5 teachers), editable by the school lead in Settings.
- Irregular attendance defaults to 3 consecutive or 5 total absences in 30 days, editable in Settings.
- Teacher assignment confirmation is a school-level decision; district or government approval workflows are out of scope.
- Mobile support targets screens from 360px wide; native mobile apps are out of scope.
- Notification delivery (email, SMS, push) is out of scope for the prototype; alerts appear within the UI only.
- Volunteer accounts can view confirmed activity details and school-level aggregates, but cannot see individual student names, IDs, or records.
- Data entered in the prototype persists in local/component state for the session; all data structures are designed to map cleanly to future REST/GraphQL endpoints.

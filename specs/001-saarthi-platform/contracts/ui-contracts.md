# UI Component Contracts & State Interfaces

**Feature**: `001-saarthi-platform` | **Date**: 2026-11-24

---

## 1. Context Interface (`SaarthiContext`)

```typescript
export interface SaarthiContextState {
  // Current user context: Primary category is 'teacher' | 'volunteer'
  // Elevated permission flag isAuthorisedSchoolLead grants headmaster capabilities
  currentUser: UserContext;
  students: Student[];
  studentAttendance: Record<string, StudentAttendanceEntry[]>; // keyed by date (YYYY-MM-DD)
  teachers: Teacher[];
  teacherAttendance: Record<string, TeacherAttendanceEntry[]>; // keyed by date (YYYY-MM-DD)
  leaves: LeaveRecord[];
  activities: ExternalActivity[];
  assignments: TeacherAssignment[];
  settings: SchoolSettings;
  
  // Actions
  switchUserContext: (userId: string) => void; // Switches active mock user (Teacher, Lead Teacher, or Volunteer)
  recordStudentAttendance: (date: string, records: Omit<StudentAttendanceEntry, 'id'>[], isLeadOverride?: boolean) => void;
  recordDropout: (studentId: string, data: { dropoutDate: string; reasonCategory: DropoutReasonCategory; verificationStatus: VerificationStatus; notes?: string }) => { success: boolean; error?: string };
  updateDropoutReason: (studentId: string, dropoutRecordId: string, data: { reasonCategory: DropoutReasonCategory; verificationStatus: VerificationStatus; notes?: string }) => { success: boolean; error?: string };
  recordFollowUp: (studentId: string, data: { promptedBy: 'dropout' | 'irregular-attendance'; dropoutRecordId?: string; date: string; responsibleStaff: string; actionTaken: string; outcome: FollowUpOutcome; notes?: string }) => { success: boolean; error?: string };
  recordReEnrolment: (studentId: string, data: { reEnrolmentDate: string; notes?: string }) => { success: boolean; error?: string };
  recordTeacherAttendance: (date: string, records: Omit<TeacherAttendanceEntry, 'id'>[]) => void;
  submitExternalActivity: (activity: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>) => void;
  confirmTeacherAssignments: (activityId: string, teacherIds: string[], overrideOptions?: { staffingReason?: string; conflictReason?: string }) => { success: boolean; warnings?: string[] };
  updateSettings: (newSettings: Partial<SchoolSettings>) => void;
}
```

---

## 2. Key Component Contracts

### `AppShell`
- **Props**: None.
- **Renders**: 
  - Top `Header` with user profile selector (Teacher, Lead Teacher, Volunteer) and quick notifications.
  - Left `SidebarNav` (filtered strictly: Volunteers see Activity Coordination, Calendar, and Aggregate School Stats; Teachers see their authorised classes, attendance, and duties; Lead Teachers see all management links).
  - Main content workspace with strict route guards: any direct URL/component access by Volunteers to individual student records redirects to Overview.

### `StudentList` & `StudentProfile`
- **Security & Authorisation Contract**:
  - **Volunteer**: Completely suppressed. Render null / access denied banner if accessed directly. No student names, IDs, or search results rendered.
  - **Teacher**: Filtered view showing only students belonging to `currentUser.assignedClasses` (unless `currentUser.isAuthorisedSchoolLead` is true).
  - **Authorised School Lead**: School-wide view across all classes and sections. Full access to dropout and re-enrolment actions.

### `AssignmentConfirmation`
- **Props**: `activityId: string; onConfirmed: () => void; onCancel: () => void;`
- **Contract**:
  - Displays activity details and target dates.
  - Multi-select for school teachers with real-time on-site headcount counter: `Available on-site: X / Min required: Y`.
  - Conflict detector: Highlights any teacher already confirmed for another activity covering those dates.
  - If `Available on-site < Min required` OR a conflict exists:
    - Primary CTA "Confirm Assignment" opens the `OverrideModal`.
    - Requires non-empty reason string before confirming.
  - Only accessible by users with `isAuthorisedSchoolLead: true`. Volunteers and non-lead teachers have view-only access.

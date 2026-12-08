# Domain Data Model: Saarthi

**Feature**: `001-saarthi-platform` | **Date**: 2026-11-24

---

## 1. Core Enumerations & Types

```typescript
// Primary User Categories (Teachers and Volunteers).
// "school-lead" is an elevated permission granted to designated teachers, not a separate primary user category.
export type PrimaryUserCategory = 'teacher' | 'volunteer';

export interface UserContext {
  id: string;
  name: string;
  category: PrimaryUserCategory;
  isAuthorisedSchoolLead: boolean; // Elevated permission flag for designated teachers (Headmaster / School Lead)
  assignedClasses?: string[];       // Specific classes teacher is authorised to view (e.g. ['8-A', '9-B'])
}

export type StudentEnrolmentStatus = 'enrolled' | 'dropped-out' | 'graduated';

export type StudentAttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type TeacherAttendanceStatus = 'present' | 'external-duty' | 'on-leave' | 'absent' | 'other';

export type DropoutReasonCategory =
  | 'financial-difficulties'
  | 'family-problems'
  | 'child-labour'
  | 'migration-relocation'
  | 'lack-parental-support'
  | 'health-issues'
  | 'transport-access'
  | 'early-marriage'
  | 'academic-difficulties'
  | 'disengagement'
  | 'other'
  | 'unknown';

export type VerificationStatus = 'reported' | 'under-follow-up' | 'verified' | 'unknown';

export type FollowUpOutcome = 'pending' | 'contacted-rejoining' | 'contacted-resistant' | 'unreachable' | 'resolved';

export type ActivityStatus = 'submitted' | 'confirmed' | 'cancelled';
```

---

## 2. Student Domain Models

```typescript
export interface ReasonAuditEntry {
  id: string;
  previousReason: DropoutReasonCategory;
  updatedReason: DropoutReasonCategory;
  previousVerification: VerificationStatus;
  updatedVerification: VerificationStatus;
  changedBy: string;
  changedAt: string; // ISO string
  notes?: string;
}

export interface DropoutRecord {
  id: string;
  studentId: string;
  dropoutDate: string; // YYYY-MM-DD
  reasonCategory: DropoutReasonCategory;
  verificationStatus: VerificationStatus;
  recordedBy: string;
  notes?: string;
  auditHistory: ReasonAuditEntry[];
}

export type FollowUpPrompt = 'dropout' | 'irregular-attendance';

export interface FollowUpRecord {
  id: string;
  studentId: string;
  dropoutRecordId?: string; // Set only when promptedBy is 'dropout'. Never inferred.
  promptedBy?: FollowUpPrompt; // Dropout event or irregular-attendance alert chosen by staff
  date: string; // YYYY-MM-DD
  responsibleStaff: string;
  actionTaken: string;
  outcome: FollowUpOutcome;
  notes?: string;
}

export interface ReEnrolmentRecord {
  id: string;
  studentId: string;
  reEnrolmentDate: string; // YYYY-MM-DD
  recordedBy: string;
  notes?: string;
}

export interface StudentAttendanceEntry {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: StudentAttendanceStatus;
  recordedBy: string;
  updatedAt?: string;
  updatedBy?: string;
  isSameDayEdit?: boolean;
}

export interface Student {
  id: string;
  studentId: string; // Display ID e.g. "STU-2024-001"
  name: string;
  class: string;     // e.g. "8"
  section: string;   // e.g. "A"
  gender: 'M' | 'F' | 'Other';
  dob: string;
  guardianName: string;
  contactNumber: string;
  enrolmentStatus: StudentEnrolmentStatus;
  dropouts: DropoutRecord[];
  followUps: FollowUpRecord[];
  reEnrolments: ReEnrolmentRecord[];
}
```

---

## 3. Teacher & Coordination Domain Models

```typescript
export interface LeaveRecord {
  id: string;
  teacherId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  leaveType: 'casual' | 'medical' | 'duty' | 'special';
  reason?: string;
}

export interface TeacherAttendanceEntry {
  id: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  status: TeacherAttendanceStatus;
  recordedBy: string;
}

export interface TeacherAssignment {
  id: string;
  teacherId: string;
  activityId: string;
  confirmedBy: string;
  confirmedAt: string;
  hasStaffingWarningOverride: boolean;
  staffingOverrideReason?: string;
  hasConflictOverride: boolean;
  conflictOverrideReason?: string;
}

export interface ExternalActivity {
  id: string;
  title: string;
  organisingInstitution: string;
  purpose: string;
  location: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  status: ActivityStatus;
  submittedBy: string; // Volunteer / NGO name
  submittedAt: string;
  assignedTeacherIds: string[];
}

export interface Teacher {
  id: string;
  teacherId: string; // e.g. "TCH-001"
  name: string;
  subjects: string[];
  isSchoolLead: boolean; // Flag indicating elevated headmaster/lead permissions
  assignedClasses: string[]; // Classes this teacher is authorised to view/mark
  contactNumber: string;
  email: string;
}
```

---

## 4. Settings & Metrics Models

```typescript
export interface SchoolSettings {
  schoolName: string;
  minimumStaffingHeadcount: number; // default: 5
  irregularAbsenceConsecutiveDays: number; // default: 3
  irregularAbsenceRollingDays: number;     // default: 5
  irregularAbsenceRollingWindowDays: number; // default: 30
}

export interface StaffingCalculation {
  date: string;
  totalTeachers: number;
  presentOnSite: number;
  onExternalDuty: number;
  onLeave: number;
  absent: number;
  isStaffingWarningTriggered: boolean;
  deficitCount: number;
}
```

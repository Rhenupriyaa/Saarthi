// Student domain types — Saarthi
// Cites: data-model.md Student, StudentAttendanceEntry, DropoutRecord,
//         ReasonAuditEntry, FollowUpRecord, ReEnrolmentRecord

export type StudentEnrolmentStatus = 'enrolled' | 'dropped-out' | 'graduated'

export type StudentAttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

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
  | 'unknown'

export type VerificationStatus = 'reported' | 'under-follow-up' | 'verified' | 'unknown'

export type FollowUpOutcome =
  | 'pending'
  | 'contacted-rejoining'
  | 'contacted-resistant'
  | 'unreachable'
  | 'resolved'

/** What prompted a follow-up. Staff choose this; it is never inferred. */
export type FollowUpPrompt = 'dropout' | 'irregular-attendance'

export interface ReasonAuditEntry {
  id: string
  previousReason: DropoutReasonCategory
  updatedReason: DropoutReasonCategory
  previousVerification: VerificationStatus
  updatedVerification: VerificationStatus
  changedBy: string
  changedAt: string // ISO string
  notes?: string
}

export interface DropoutRecord {
  id: string
  studentId: string
  dropoutDate: string // YYYY-MM-DD
  reasonCategory: DropoutReasonCategory
  verificationStatus: VerificationStatus
  recordedBy: string
  notes?: string
  auditHistory: ReasonAuditEntry[]
}

export interface FollowUpRecord {
  id: string
  studentId: string
  /** Present only when promptedBy is 'dropout'. Never filled in automatically. */
  dropoutRecordId?: string
  /** The dropout event or irregular-attendance alert this follow-up responds to. */
  promptedBy?: FollowUpPrompt
  date: string // YYYY-MM-DD
  responsibleStaff: string
  actionTaken: string
  outcome: FollowUpOutcome
  notes?: string
}

export interface ReEnrolmentRecord {
  id: string
  studentId: string
  reEnrolmentDate: string // YYYY-MM-DD
  recordedBy: string
  notes?: string
}

export interface StudentAttendanceEntry {
  id: string
  studentId: string
  date: string // YYYY-MM-DD
  status: StudentAttendanceStatus
  recordedBy: string
  updatedAt?: string
  updatedBy?: string
  isSameDayEdit?: boolean
  previousStatus?: StudentAttendanceStatus
}

export interface Student {
  id: string
  studentId: string // e.g. "STU-2024-001"
  name: string
  class: string   // e.g. "8"
  section: string // e.g. "A"
  gender: 'M' | 'F' | 'Other'
  dob: string
  guardianName: string
  contactNumber: string
  enrolmentStatus: StudentEnrolmentStatus
  dropouts: DropoutRecord[]
  followUps: FollowUpRecord[]
  reEnrolments: ReEnrolmentRecord[]
}

// Teacher and coordination domain types — Saarthi
// Cites: data-model.md Teacher, TeacherAttendanceEntry, LeaveRecord,
//         ExternalActivity, TeacherAssignment

export type TeacherAttendanceStatus =
  | 'present'
  | 'external-duty'
  | 'on-leave'
  | 'absent'
  | 'other'

export type ActivityStatus = 'submitted' | 'confirmed' | 'cancelled'

export interface LeaveRecord {
  id: string
  teacherId: string
  startDate: string // YYYY-MM-DD
  endDate: string   // YYYY-MM-DD
  leaveType: 'casual' | 'medical' | 'duty' | 'special'
  reason?: string
}

export interface TeacherAttendanceEntry {
  id: string
  teacherId: string
  date: string // YYYY-MM-DD
  status: TeacherAttendanceStatus
  recordedBy: string
}

export interface TeacherAssignment {
  id: string
  teacherId: string
  activityId: string
  confirmedBy: string
  confirmedAt: string
  hasStaffingWarningOverride: boolean
  staffingOverrideReason?: string
  hasConflictOverride: boolean
  conflictOverrideReason?: string
}

export interface ExternalActivity {
  id: string
  title: string
  organisingInstitution: string
  purpose: string
  location: string
  startDate: string // YYYY-MM-DD
  endDate: string   // YYYY-MM-DD
  status: ActivityStatus
  submittedBy: string
  submittedAt: string
  assignedTeacherIds: string[]
}

export interface Teacher {
  id: string
  isActive?: boolean
  teacherId: string // e.g. "TCH-001"
  name: string
  subjects: string[]
  isSchoolLead: boolean
  assignedClasses: string[] // e.g. ["8-A", "9-B"]
  contactNumber: string
  email: string
}

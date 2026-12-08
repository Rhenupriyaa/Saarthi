// Saarthi centralized state management context (T011)
// Conforms to ui-contracts.md, spec.md, and constitution.md
// Pure React 19 + TypeScript, zero external state libraries.

import { createContext, useContext, useReducer, type ReactNode } from 'react'
import type {
  Student,
  StudentAttendanceEntry,
  DropoutRecord,
  ReasonAuditEntry,
  FollowUpRecord,
  ReEnrolmentRecord,
  DropoutReasonCategory,
  VerificationStatus,
  FollowUpOutcome,
  FollowUpPrompt,
} from '@/types/student'
import type {
  Teacher,
  TeacherAttendanceEntry,
  LeaveRecord,
  ExternalActivity,
  TeacherAssignment,
} from '@/types/teacher'
import type { UserContext, SchoolSettings } from '@/types/common'
import { mockStudents } from '@/data/mockStudents'
import { mockTeachers } from '@/data/mockTeachers'
import { mockActivities } from '@/data/mockActivities'
import { defaultSettings } from '@/data/mockSettings'
import {
  calculateStudentAbsenceAlert,
  calculateTeacherAvailability,
  detectTeacherConflict,
  getActivityDateRange,
  getChronologicallyLatestDropout,
  getTodayDateString,
  isValidReEnrolmentDate,
  resolveTeacherForUser,
} from '@/lib/calculations'

// ─── Mock Users (Role Switching) ──────────────────────────────────────────────

export const MOCK_USERS: UserContext[] = [
  {
    id: 'u-lead',
    name: 'Meena Joshi',
    category: 'teacher',
    isAuthorisedSchoolLead: true,
    assignedClasses: ['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'],
  },
  {
    id: 'u-teacher',
    name: 'Kavitha Nair',
    category: 'teacher',
    isAuthorisedSchoolLead: false,
    assignedClasses: ['8-A', '8-B', '9-A'],
  },
  {
    id: 'u-volunteer',
    name: 'Rajan Volunteer',
    category: 'volunteer',
    isAuthorisedSchoolLead: false,
    assignedClasses: [],
  },
]

// ─── Initial Mock Data ────────────────────────────────────────────────────────

export const initialLeaves: LeaveRecord[] = [
  {
    id: 'l1',
    teacherId: 't9',
    startDate: '2024-11-20',
    endDate: '2024-11-30',
    leaveType: 'medical',
    reason: 'Medical recovery after surgery',
  },
]

export const initialAssignments: TeacherAssignment[] = [
  {
    id: 'asg1',
    teacherId: 't5',
    activityId: 'act1',
    confirmedBy: 'Meena Joshi',
    confirmedAt: '2024-11-20T10:00:00Z',
    hasStaffingWarningOverride: false,
    hasConflictOverride: false,
  },
]

// 7 present, 1 duty, 1 leave, 1 absent (matches validation scenario 3)
export const initialTeacherAttendance: Record<string, TeacherAttendanceEntry[]> = {
  '2024-11-24': [
    { id: 'ta-1', teacherId: 't1', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-2', teacherId: 't2', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-3', teacherId: 't3', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-4', teacherId: 't4', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-5', teacherId: 't5', date: '2024-11-24', status: 'external-duty', recordedBy: 'Meena Joshi' },
    { id: 'ta-6', teacherId: 't6', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-7', teacherId: 't7', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-8', teacherId: 't8', date: '2024-11-24', status: 'present', recordedBy: 'Meena Joshi' },
    { id: 'ta-9', teacherId: 't9', date: '2024-11-24', status: 'on-leave', recordedBy: 'Meena Joshi' },
    { id: 'ta-10', teacherId: 't10', date: '2024-11-24', status: 'absent', recordedBy: 'Meena Joshi' },
  ],
}

export const initialStudentAttendance: Record<string, StudentAttendanceEntry[]> = {
  '2024-11-22': [
    { id: 'sa-1', studentId: 's1', date: '2024-11-22', status: 'present', recordedBy: 'Kavitha Nair' },
    { id: 'sa-2', studentId: 's2', date: '2024-11-22', status: 'present', recordedBy: 'Kavitha Nair' },
    { id: 'sa-3', studentId: 's7', date: '2024-11-22', status: 'present', recordedBy: 'Kavitha Nair' },
  ],
}

// ─── State Interface ──────────────────────────────────────────────────────────

export type ActionResult = { success: true } | { success: false; error: string }

export interface SaarthiState {
  currentUser: UserContext
  students: Student[]
  studentAttendance: Record<string, StudentAttendanceEntry[]>
  teachers: Teacher[]
  teacherAttendance: Record<string, TeacherAttendanceEntry[]>
  leaves: LeaveRecord[]
  activities: ExternalActivity[]
  assignments: TeacherAssignment[]
  settings: SchoolSettings
}

export interface SaarthiContextValue extends SaarthiState {
  switchUserContext: (userId: string) => void
  recordStudentAttendance: (
    date: string,
    records: Omit<StudentAttendanceEntry, 'id'>[],
    isLeadOverride?: boolean,
  ) => void
  recordDropout: (
    studentId: string,
    data: {
      dropoutDate: string
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    },
  ) => ActionResult
  updateDropoutReason: (
    studentId: string,
    dropoutRecordId: string,
    data: {
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    },
  ) => ActionResult
  recordFollowUp: (
    studentId: string,
    data: {
      promptedBy: FollowUpPrompt
      dropoutRecordId?: string
      date: string
      responsibleStaff: string
      actionTaken: string
      outcome: FollowUpOutcome
      notes?: string
    },
  ) => ActionResult
  recordReEnrolment: (
    studentId: string,
    data: {
      reEnrolmentDate: string
      notes?: string
    },
  ) => ActionResult
  recordTeacherAttendance: (
    date: string,
    records: Omit<TeacherAttendanceEntry, 'id'>[],
  ) => void
  recordLeave: (
    data: Omit<LeaveRecord, 'id'>,
  ) => ActionResult
  submitExternalActivity: (
    activity: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>,
  ) => ActionResult
  confirmTeacherAssignments: (
    activityId: string,
    teacherIds: string[],
    overrideOptions?: { staffingReason?: string; conflictReason?: string },
  ) => { success: boolean; warnings?: string[] }
  updateSettings: (newSettings: Partial<SchoolSettings>) => ActionResult
}

// ─── Action Types ─────────────────────────────────────────────────────────────

type Action =
  | { type: 'SWITCH_USER'; payload: { userId: string } }
  | {
    type: 'RECORD_STUDENT_ATTENDANCE'
    payload: {
      date: string
      records: Omit<StudentAttendanceEntry, 'id'>[]
      isLeadOverride?: boolean
    }
  }
  | {
    type: 'RECORD_DROPOUT'
    payload: {
      studentId: string
      dropoutDate: string
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    }
  }
  | {
    type: 'UPDATE_DROPOUT_REASON'
    payload: {
      studentId: string
      dropoutRecordId: string
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    }
  }
  | {
    type: 'RECORD_FOLLOW_UP'
    payload: {
      studentId: string
      promptedBy: FollowUpPrompt
      dropoutRecordId?: string
      date: string
      responsibleStaff: string
      actionTaken: string
      outcome: FollowUpOutcome
      notes?: string
    }
  }
  | {
    type: 'RECORD_RE_ENROLMENT'
    payload: {
      studentId: string
      reEnrolmentDate: string
      notes?: string
    }
  }
  | {
    type: 'RECORD_TEACHER_ATTENDANCE'
    payload: {
      date: string
      records: Omit<TeacherAttendanceEntry, 'id'>[]
    }
  }
  | {
    type: 'RECORD_LEAVE'
    payload: Omit<LeaveRecord, 'id'>
  }
  | {
    type: 'SUBMIT_EXTERNAL_ACTIVITY'
    payload: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>
  }
  | {
    type: 'CONFIRM_TEACHER_ASSIGNMENTS'
    payload: {
      activityId: string
      teacherIds: string[]
      overrideOptions?: { staffingReason?: string; conflictReason?: string }
    }
  }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<SchoolSettings> }

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: SaarthiState = {
  currentUser: MOCK_USERS[1], // Default: Kavitha Nair (Teacher view)
  students: mockStudents,
  studentAttendance: initialStudentAttendance,
  teachers: mockTeachers,
  teacherAttendance: initialTeacherAttendance,
  leaves: initialLeaves,
  activities: mockActivities,
  assignments: initialAssignments,
  settings: defaultSettings,
}

// ─── Authorisation ────────────────────────────────────────────────────────────

function isSchoolLead(user: UserContext): boolean {
  return user.category === 'teacher' && user.isAuthorisedSchoolLead
}

function teacherCanAccessStudent(user: UserContext, student: Student): boolean {
  if (user.category !== 'teacher') return false
  if (user.isAuthorisedSchoolLead) return true
  if (user.assignedClasses.length === 0) return true
  return user.assignedClasses.includes(`${student.class}-${student.section}`)
}

function validateRecordDropout(
  state: SaarthiState,
  payload: { studentId: string; reasonCategory: DropoutReasonCategory },
): string | null {
  if (!isSchoolLead(state.currentUser)) {
    return 'Only an authorised School Lead can record a dropout.'
  }
  const student = state.students.find((s) => s.id === payload.studentId)
  if (!student) return 'Student not found.'
  if (student.enrolmentStatus !== 'enrolled') {
    return 'A dropout can only be recorded for a student who is currently enrolled.'
  }
  if (!payload.reasonCategory) {
    return 'A dropout reason must be explicitly selected. The system does not infer one.'
  }
  return null
}

function validateUpdateDropoutReason(
  state: SaarthiState,
  payload: {
    studentId: string
    dropoutRecordId: string
    reasonCategory: DropoutReasonCategory
    verificationStatus: VerificationStatus
    notes?: string
  },
): string | null {
  if (!isSchoolLead(state.currentUser)) {
    return 'Only an authorised School Lead can update a dropout reason or verification status.'
  }
  const student = state.students.find((s) => s.id === payload.studentId)
  if (!student) return 'Student not found.'
  const dropout = student.dropouts.find((d) => d.id === payload.dropoutRecordId)
  if (!dropout) return 'Dropout record not found.'
  if (!payload.notes?.trim()) {
    return 'A change note is required so the audit history explains this update.'
  }
  if (
    dropout.reasonCategory === payload.reasonCategory &&
    dropout.verificationStatus === payload.verificationStatus
  ) {
    return 'Change the reason or the verification status. An unchanged record is not added to the audit history.'
  }
  return null
}

function validateRecordFollowUp(
  state: SaarthiState,
  payload: {
    studentId: string
    promptedBy: FollowUpPrompt
    dropoutRecordId?: string
    actionTaken: string
    responsibleStaff: string
  },
): string | null {
  if (state.currentUser.category === 'volunteer') {
    return 'Volunteers cannot record or view individual student follow-ups.'
  }
  const student = state.students.find((s) => s.id === payload.studentId)
  if (!student) return 'Student not found.'
  if (!teacherCanAccessStudent(state.currentUser, student)) {
    return 'You can only record follow-ups for students in your assigned classes.'
  }
  if (!payload.actionTaken.trim() || !payload.responsibleStaff.trim()) {
    return 'A follow-up needs the action taken and the responsible staff member.'
  }
  if (payload.promptedBy === 'dropout') {
    if (!payload.dropoutRecordId) {
      return 'Choose the dropout event this follow-up is about.'
    }
    const linked = student.dropouts.some((d) => d.id === payload.dropoutRecordId)
    if (!linked) return 'That dropout record does not belong to this student.'
    return null
  }
  if (payload.promptedBy === 'irregular-attendance') {
    const entries = Object.values(state.studentAttendance).flat()
    const alert = calculateStudentAbsenceAlert(student.id, entries, state.settings)
    if (!alert.hasAlert) {
      return 'This student does not have an active irregular-attendance alert to attach this follow-up to.'
    }
    return null
  }
  return 'Choose the dropout or irregular-attendance alert this follow-up responds to.'
}

function validateRecordReEnrolment(
  state: SaarthiState,
  payload: { studentId: string; reEnrolmentDate: string },
): string | null {
  if (!isSchoolLead(state.currentUser)) {
    return 'Only an authorised School Lead can record a re-enrolment.'
  }
  const student = state.students.find((s) => s.id === payload.studentId)
  if (!student) return 'Student not found.'
  if (student.enrolmentStatus !== 'dropped-out') {
    return 'Re-enrolment can only be recorded for a student who is currently dropped out.'
  }
  const latestDropout = getChronologicallyLatestDropout(student.dropouts)
  if (!latestDropout) {
    return 'Re-enrolment requires an existing dropout record. Earlier records are never removed.'
  }
  if (!isValidReEnrolmentDate(payload.reEnrolmentDate, latestDropout.dropoutDate)) {
    return `Re-enrolment date (${payload.reEnrolmentDate}) must be after the latest dropout date (${latestDropout.dropoutDate}).`
  }
  return null
}

function validateSubmitExternalActivity(
  state: SaarthiState,
  payload: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>,
): string | null {
  if (state.currentUser.category !== 'volunteer' && !isSchoolLead(state.currentUser)) {
    return 'Only Educational Volunteers or Authorised School Leads may submit external activity announcements.'
  }
  if (
    !payload.title.trim() ||
    !payload.organisingInstitution.trim() ||
    !payload.purpose.trim() ||
    !payload.location.trim() ||
    !payload.startDate ||
    !payload.endDate ||
    !payload.submittedBy.trim()
  ) {
    return 'All activity announcement fields (title, institution, purpose, location, dates, submitter) are required.'
  }
  if (payload.startDate > payload.endDate) {
    return 'Activity start date cannot be after end date.'
  }
  return null
}

function validateConfirmTeacherAssignments(
  state: SaarthiState,
  activityId: string,
  teacherIds: string[],
  overrideOptions?: { staffingReason?: string; conflictReason?: string },
): string[] {
  const warnings: string[] = []
  if (!isSchoolLead(state.currentUser)) {
    warnings.push('Only an Authorised School Lead can confirm teacher assignments (FR-005, FR-100).')
    return warnings
  }
  const activity = state.activities.find((a) => a.id === activityId)
  if (!activity) {
    warnings.push('Activity announcement not found.')
    return warnings
  }
  if (activity.status === 'cancelled') {
    warnings.push('Cannot assign teachers to a cancelled activity.')
    return warnings
  }
  if (teacherIds.length === 0) {
    warnings.push('Select at least one teacher to confirm this assignment.')
    return warnings
  }

  const confirmedActivityDates = new Map<string, { startDate: string; endDate: string }>()
  for (const act of state.activities) {
    if (act.status === 'confirmed' && act.id !== activityId) {
      confirmedActivityDates.set(act.id, { startDate: act.startDate, endDate: act.endDate })
    }
  }
  confirmedActivityDates.set(activityId, { startDate: activity.startDate, endDate: activity.endDate })

  const otherAssignments = state.assignments.filter((a) => a.activityId !== activityId)
  const syntheticAssignments: TeacherAssignment[] = [
    ...otherAssignments,
    ...teacherIds.map((teacherId) => ({
      id: `preview-${teacherId}`,
      teacherId,
      activityId,
      confirmedBy: state.currentUser.name,
      confirmedAt: '',
      hasStaffingWarningOverride: false,
      hasConflictOverride: false,
    })),
  ]

  const activityDates = getActivityDateRange(activity.startDate, activity.endDate)
  const hasStaffingBreach = activityDates.some((date) => {
    const entries = state.teacherAttendance[date] || []
    const calc = calculateTeacherAvailability(
      date,
      state.teachers.length,
      entries,
      state.leaves,
      syntheticAssignments,
      confirmedActivityDates,
      state.settings,
    )
    return calc.isStaffingWarningTriggered
  })

  if (hasStaffingBreach && !overrideOptions?.staffingReason?.trim()) {
    warnings.push(
      `Confirming drops on-site faculty below the minimum threshold of ${state.settings.minimumStaffingHeadcount}. Enter a staffing override reason to proceed (FR-104).`,
    )
  }

  const hasConflict = teacherIds.some((tId) =>
    detectTeacherConflict(tId, activity.startDate, activity.endDate, otherAssignments, confirmedActivityDates),
  )
  if (hasConflict && !overrideOptions?.conflictReason?.trim()) {
    warnings.push(
      'One or more selected teachers have an overlapping confirmed external duty. Enter a conflict override reason to proceed (FR-106).',
    )
  }

  return warnings
}

function validateUpdateSettings(
  state: SaarthiState,
  payload: Partial<SchoolSettings>,
): string | null {
  if (!isSchoolLead(state.currentUser)) {
    return 'Only an Authorised School Lead can modify school staffing and absence settings (FR-007).'
  }
  const merged: SchoolSettings = { ...state.settings, ...payload }
  if (!merged.schoolName.trim()) {
    return 'School name cannot be empty.'
  }
  if (!Number.isInteger(merged.minimumStaffingHeadcount) || merged.minimumStaffingHeadcount < 1) {
    return 'Minimum on-site teacher headcount must be a whole number of at least 1.'
  }
  if (
    !Number.isInteger(merged.irregularAbsenceConsecutiveDays) ||
    merged.irregularAbsenceConsecutiveDays < 1
  ) {
    return 'Consecutive absence threshold must be at least 1 day.'
  }
  if (
    !Number.isInteger(merged.irregularAbsenceRollingDays) ||
    merged.irregularAbsenceRollingDays < 1
  ) {
    return 'Rolling total absence threshold must be at least 1 day.'
  }
  if (
    !Number.isInteger(merged.irregularAbsenceRollingWindowDays) ||
    merged.irregularAbsenceRollingWindowDays < merged.irregularAbsenceRollingDays
  ) {
    return 'Rolling window duration must be at least equal to the rolling absence threshold.'
  }
  return null
}

// ─── Reducer ──────────────────────────────────────────────────────────────────

function saarthiReducer(state: SaarthiState, action: Action): SaarthiState {
  switch (action.type) {
    case 'SWITCH_USER': {
      const targetUser = MOCK_USERS.find((u) => u.id === action.payload.userId)
      if (!targetUser) return state
      return { ...state, currentUser: targetUser }
    }

    case 'RECORD_STUDENT_ATTENDANCE': {
      if (state.currentUser.category === 'volunteer') return state
      const { date, records, isLeadOverride } = action.payload
      const nowIso = new Date().toISOString()
      const isSameDay = date === getTodayDateString()
      if (!isSameDay && !isSchoolLead(state.currentUser)) return state

      const existingEntries = state.studentAttendance[date] || []
      const existingMap = new Map(existingEntries.map((e) => [e.studentId, e]))

      for (const rec of records) {
        const existing = existingMap.get(rec.studentId)
        if (existing) {
          const wasChanged = existing.status !== rec.status
          existingMap.set(rec.studentId, {
            ...existing,
            status: rec.status,
            previousStatus: wasChanged ? existing.status : existing.previousStatus,
            updatedAt: wasChanged ? nowIso : existing.updatedAt,
            updatedBy: wasChanged ? state.currentUser.name : existing.updatedBy,
            isSameDayEdit: isSameDay,
          })
        } else {
          existingMap.set(rec.studentId, {
            ...rec,
            id: `sa-${rec.studentId}-${date}-${Math.random().toString(36).slice(2, 7)}`,
            recordedBy: state.currentUser.name,
            updatedAt: isLeadOverride ? nowIso : undefined,
            updatedBy: isLeadOverride ? state.currentUser.name : undefined,
            isSameDayEdit: isSameDay,
          })
        }
      }

      return {
        ...state,
        studentAttendance: {
          ...state.studentAttendance,
          [date]: Array.from(existingMap.values()),
        },
      }
    }

    case 'RECORD_DROPOUT': {
      if (validateRecordDropout(state, action.payload)) return state
      const { studentId, dropoutDate, reasonCategory, verificationStatus, notes } = action.payload

      const newDropoutId = `do-${Date.now()}`

      const newDropoutRecord: DropoutRecord = {
        id: newDropoutId,
        studentId,
        dropoutDate,
        reasonCategory,
        verificationStatus,
        recordedBy: state.currentUser.name,
        notes,
        auditHistory: [],
      }

      const updatedStudents = state.students.map((student) => {
        if (student.id !== studentId) return student
        return {
          ...student,
          enrolmentStatus: 'dropped-out' as const,
          dropouts: [...student.dropouts, newDropoutRecord],
        }
      })

      return { ...state, students: updatedStudents }
    }

    case 'UPDATE_DROPOUT_REASON': {
      if (validateUpdateDropoutReason(state, action.payload)) return state
      const { studentId, dropoutRecordId, reasonCategory, verificationStatus, notes } = action.payload
      const nowIso = new Date().toISOString()

      const updatedStudents = state.students.map((student) => {
        if (student.id !== studentId) return student

        const updatedDropouts = student.dropouts.map((dropout) => {
          if (dropout.id !== dropoutRecordId) return dropout

          const auditEntry: ReasonAuditEntry = {
            id: `aud-${Date.now()}`,
            previousReason: dropout.reasonCategory,
            updatedReason: reasonCategory,
            previousVerification: dropout.verificationStatus,
            updatedVerification: verificationStatus,
            changedBy: state.currentUser.name,
            changedAt: nowIso,
            notes,
          }

          return {
            ...dropout,
            reasonCategory,
            verificationStatus,
            auditHistory: [...dropout.auditHistory, auditEntry],
          }
        })

        return { ...student, dropouts: updatedDropouts }
      })

      return { ...state, students: updatedStudents }
    }

    case 'RECORD_FOLLOW_UP': {
      if (validateRecordFollowUp(state, action.payload)) return state
      const { studentId, promptedBy, dropoutRecordId, date, responsibleStaff, actionTaken, outcome, notes } =
        action.payload

      const newFollowUp: FollowUpRecord = {
        id: `fu-${Date.now()}`,
        studentId,
        promptedBy,
        dropoutRecordId: promptedBy === 'dropout' ? dropoutRecordId : undefined,
        date,
        responsibleStaff,
        actionTaken,
        outcome,
        notes,
      }

      const updatedStudents = state.students.map((student) => {
        if (student.id !== studentId) return student
        return {
          ...student,
          followUps: [...student.followUps, newFollowUp],
        }
      })

      return { ...state, students: updatedStudents }
    }

    case 'RECORD_RE_ENROLMENT': {
      if (validateRecordReEnrolment(state, action.payload)) return state
      const { studentId, reEnrolmentDate, notes } = action.payload

      const newReEnrolment: ReEnrolmentRecord = {
        id: `re-${Date.now()}`,
        studentId,
        reEnrolmentDate,
        recordedBy: state.currentUser.name,
        notes,
      }

      const updatedStudents = state.students.map((student) => {
        if (student.id !== studentId) return student
        return {
          ...student,
          enrolmentStatus: 'enrolled' as const,
          reEnrolments: [...student.reEnrolments, newReEnrolment],
        }
      })

      return { ...state, students: updatedStudents }
    }

    case 'RECORD_TEACHER_ATTENDANCE': {
      if (state.currentUser.category === 'volunteer') return state
      const { date, records } = action.payload
      if (date !== getTodayDateString() && !isSchoolLead(state.currentUser)) return state
      const mappedRecords: TeacherAttendanceEntry[] = records.map((rec) => ({
        ...rec,
        id: `ta-${rec.teacherId}-${date}-${Math.random().toString(36).slice(2, 7)}`,
        recordedBy: state.currentUser.name,
      }))

      return {
        ...state,
        teacherAttendance: {
          ...state.teacherAttendance,
          [date]: mappedRecords,
        },
      }
    }

    case 'RECORD_LEAVE': {
      if (state.currentUser.category === 'volunteer') return state
      const ownTeacher = resolveTeacherForUser(state.currentUser, state.teachers)
      if (!isSchoolLead(state.currentUser) && ownTeacher?.id !== action.payload.teacherId) {
        return state
      }
      if (action.payload.startDate > action.payload.endDate) return state
      const newLeave: LeaveRecord = {
        ...action.payload,
        id: `lv-${Date.now()}`,
      }
      return {
        ...state,
        leaves: [newLeave, ...state.leaves],
      }
    }

    case 'SUBMIT_EXTERNAL_ACTIVITY': {
      if (validateSubmitExternalActivity(state, action.payload)) return state
      const nowIso = new Date().toISOString()
      const newActivity: ExternalActivity = {
        title: action.payload.title.trim(),
        organisingInstitution: action.payload.organisingInstitution.trim(),
        purpose: action.payload.purpose.trim(),
        location: action.payload.location.trim(),
        startDate: action.payload.startDate,
        endDate: action.payload.endDate,
        submittedBy: action.payload.submittedBy.trim(),
        id: `act-${Date.now()}`,
        status: 'submitted',
        submittedAt: nowIso,
        assignedTeacherIds: [],
      }

      return {
        ...state,
        activities: [newActivity, ...state.activities],
      }
    }

    case 'CONFIRM_TEACHER_ASSIGNMENTS': {
      const { activityId, teacherIds, overrideOptions } = action.payload
      if (validateConfirmTeacherAssignments(state, activityId, teacherIds, overrideOptions).length > 0) {
        return state
      }
      const nowIso = new Date().toISOString()

      // Update activity
      const updatedActivities = state.activities.map((act) =>
        act.id === activityId
          ? { ...act, status: 'confirmed' as const, assignedTeacherIds: teacherIds }
          : act,
      )

      // Create new assignments
      const newAssignments: TeacherAssignment[] = teacherIds.map((tId) => ({
        id: `asg-${tId}-${activityId}-${Date.now()}`,
        teacherId: tId,
        activityId,
        confirmedBy: state.currentUser.name,
        confirmedAt: nowIso,
        hasStaffingWarningOverride: Boolean(overrideOptions?.staffingReason),
        staffingOverrideReason: overrideOptions?.staffingReason,
        hasConflictOverride: Boolean(overrideOptions?.conflictReason),
        conflictOverrideReason: overrideOptions?.conflictReason,
      }))

      // Remove previous assignments for this activity if re-confirming
      const filteredAssignments = state.assignments.filter((a) => a.activityId !== activityId)

      return {
        ...state,
        activities: updatedActivities,
        assignments: [...filteredAssignments, ...newAssignments],
      }
    }

    case 'UPDATE_SETTINGS': {
      if (validateUpdateSettings(state, action.payload)) return state
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload,
          schoolName:
            action.payload.schoolName !== undefined
              ? action.payload.schoolName.trim()
              : state.settings.schoolName,
        },
      }
    }

    default:
      return state
  }
}

// ─── Context & Provider ───────────────────────────────────────────────────────

const SaarthiContext = createContext<SaarthiContextValue | null>(null)

export interface SaarthiProviderProps {
  children: ReactNode
}

export function SaarthiProvider({ children }: SaarthiProviderProps) {
  const [state, dispatch] = useReducer(saarthiReducer, initialState)

  const switchUserContext = (userId: string) => {
    dispatch({ type: 'SWITCH_USER', payload: { userId } })
  }

  const recordStudentAttendance = (
    date: string,
    records: Omit<StudentAttendanceEntry, 'id'>[],
    isLeadOverride?: boolean,
  ) => {
    dispatch({
      type: 'RECORD_STUDENT_ATTENDANCE',
      payload: { date, records, isLeadOverride },
    })
  }

  const recordDropout = (
    studentId: string,
    data: {
      dropoutDate: string
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    },
  ): ActionResult => {
    const payload = { studentId, ...data }
    const error = validateRecordDropout(state, payload)
    if (error) return { success: false, error }
    dispatch({ type: 'RECORD_DROPOUT', payload })
    return { success: true }
  }

  const updateDropoutReason = (
    studentId: string,
    dropoutRecordId: string,
    data: {
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    },
  ): ActionResult => {
    const payload = { studentId, dropoutRecordId, ...data }
    const error = validateUpdateDropoutReason(state, payload)
    if (error) return { success: false, error }
    dispatch({ type: 'UPDATE_DROPOUT_REASON', payload })
    return { success: true }
  }

  const recordFollowUp = (
    studentId: string,
    data: {
      promptedBy: FollowUpPrompt
      dropoutRecordId?: string
      date: string
      responsibleStaff: string
      actionTaken: string
      outcome: FollowUpOutcome
      notes?: string
    },
  ): ActionResult => {
    const payload = { studentId, ...data }
    const error = validateRecordFollowUp(state, payload)
    if (error) return { success: false, error }
    dispatch({ type: 'RECORD_FOLLOW_UP', payload })
    return { success: true }
  }

  const recordReEnrolment = (
    studentId: string,
    data: {
      reEnrolmentDate: string
      notes?: string
    },
  ): ActionResult => {
    const payload = { studentId, ...data }
    const error = validateRecordReEnrolment(state, payload)
    if (error) return { success: false, error }
    dispatch({ type: 'RECORD_RE_ENROLMENT', payload })
    return { success: true }
  }

  const recordTeacherAttendance = (
    date: string,
    records: Omit<TeacherAttendanceEntry, 'id'>[],
  ) => {
    dispatch({
      type: 'RECORD_TEACHER_ATTENDANCE',
      payload: { date, records },
    })
  }

  const recordLeave = (
    data: Omit<LeaveRecord, 'id'>,
  ): ActionResult => {
    if (state.currentUser.category === 'volunteer') {
      return { success: false, error: 'Educational volunteers cannot record staff leave.' }
    }
    const ownTeacher = resolveTeacherForUser(state.currentUser, state.teachers)
    if (!isSchoolLead(state.currentUser) && ownTeacher?.id !== data.teacherId) {
      return {
        success: false,
        error: 'Teachers may only log leave for their own record unless elevated as School Lead.',
      }
    }
    if (!data.teacherId || !data.startDate || !data.endDate || !data.leaveType) {
      return { success: false, error: 'Please provide teacher, leave type, start date, and end date.' }
    }
    if (data.startDate > data.endDate) {
      return { success: false, error: 'Start date cannot be after end date.' }
    }
    dispatch({
      type: 'RECORD_LEAVE',
      payload: data,
    })
    return { success: true }
  }

  const submitExternalActivity = (
    activity: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>,
  ): ActionResult => {
    const error = validateSubmitExternalActivity(state, activity)
    if (error) return { success: false, error }
    dispatch({
      type: 'SUBMIT_EXTERNAL_ACTIVITY',
      payload: activity,
    })
    return { success: true }
  }

  const confirmTeacherAssignments = (
    activityId: string,
    teacherIds: string[],
    overrideOptions?: { staffingReason?: string; conflictReason?: string },
  ): { success: boolean; warnings?: string[] } => {
    const warnings = validateConfirmTeacherAssignments(state, activityId, teacherIds, overrideOptions)
    if (warnings.length > 0) {
      return { success: false, warnings }
    }
    dispatch({
      type: 'CONFIRM_TEACHER_ASSIGNMENTS',
      payload: { activityId, teacherIds, overrideOptions },
    })
    return { success: true }
  }

  const updateSettings = (newSettings: Partial<SchoolSettings>): ActionResult => {
    const error = validateUpdateSettings(state, newSettings)
    if (error) return { success: false, error }
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: newSettings,
    })
    return { success: true }
  }

  const value: SaarthiContextValue = {
    ...state,
    switchUserContext,
    recordStudentAttendance,
    recordDropout,
    updateDropoutReason,
    recordFollowUp,
    recordReEnrolment,
    recordTeacherAttendance,
    recordLeave,
    submitExternalActivity,
    confirmTeacherAssignments,
    updateSettings,
  }

  return <SaarthiContext.Provider value={value}>{children}</SaarthiContext.Provider>
}

// ─── Custom Hook ──────────────────────────────────────────────────────────────

export function useSaarthi(): SaarthiContextValue {
  const context = useContext(SaarthiContext)
  if (!context) {
    throw new Error('useSaarthi must be used within a SaarthiProvider')
  }
  return context
}

export { SaarthiContext }

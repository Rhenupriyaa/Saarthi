// Saarthi centralized state management context (T011)
// Conforms to ui-contracts.md, spec.md, and constitution.md
// Pure React 19 + TypeScript, zero external state libraries.

import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import {
  ApiError,
  clearAuthToken,
  fetchActivityReports,
  fetchCurrentUser,
  fetchExternalDuties,
  fetchOverview,
  fetchSchoolSettings,
  fetchSchoolTeacherAttendance,
  fetchStudents,
  fetchTeachers,
  getAuthToken,
  loginWithEmailPassword,
  patchActivityReport,
  patchDropoutReason,
  patchSchoolSettings,
  patchStudent,
  patchTeacher,
  patchTeacherAssignedClasses,
  patchTeacherLeadStatus,
  postActivityReport,
  postActivityReportReview,
  postDropout,
  postExternalDuty,
  postExternalDutyAssignments,
  postExternalDutyCancel,
  postExternalDutyPublish,
  postFollowUp,
  postReEnrolment,
  postStudent,
  postStudentAttendance,
  postTeacher,
  postTeacherAttendance,
  postTeacherLeave,
  type PublicUser,
} from '@/lib/api'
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

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'
export type DataStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface SaarthiContextValue extends SaarthiState {
  authStatus: AuthStatus
  authError: string | null
  authenticatedUser: PublicUser | null
  dataStatus: DataStatus
  dataError: string | null
  refreshData: () => Promise<void>
  login: (email: string, password: string) => Promise<ActionResult>
  logout: () => void
  switchUserContext: (userId: string) => void
  recordStudentAttendance: (
    date: string,
    records: Omit<StudentAttendanceEntry, 'id'>[],
    isLeadOverride?: boolean,
  ) => Promise<ActionResult>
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
  ) => Promise<ActionResult>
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
  createStudent: (data: Parameters<typeof postStudent>[0]) => Promise<ActionResult>
  updateStudent: (studentId: string, data: Parameters<typeof patchStudent>[1]) => Promise<ActionResult>
  createTeacher: (data: Parameters<typeof postTeacher>[0]) => Promise<ActionResult>
  updateTeacher: (teacherId: string, data: Parameters<typeof patchTeacher>[1]) => Promise<ActionResult>
  updateTeacherAssignedClasses: (teacherId: string, assignedClasses: string[]) => Promise<ActionResult>
  updateTeacherLeadStatus: (teacherId: string, isAuthorisedSchoolLead: boolean) => Promise<ActionResult>
  createActivityReport: (data: Parameters<typeof postActivityReport>[0]) => Promise<ActionResult>
  updateActivityReport: (id: string, data: Parameters<typeof patchActivityReport>[1]) => Promise<ActionResult>
  reviewActivityReport: (id: string, data: Parameters<typeof postActivityReportReview>[1]) => Promise<ActionResult>
  publishExternalDuty: (id: string) => Promise<ActionResult>
  cancelExternalDuty: (id: string) => Promise<ActionResult>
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
  | { type: 'SET_AUTHENTICATED_USER'; payload: PublicUser }
  | { type: 'HYDRATE_FROM_API'; payload: Partial<SaarthiState> }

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

    case 'SET_AUTHENTICATED_USER': {
      const user = action.payload
      const mappedUser: UserContext = {
        id: user.id,
        name: user.name,
        category: user.role,
        isAuthorisedSchoolLead: user.isAuthorisedSchoolLead,
        assignedClasses: user.teacherProfile?.assignedClasses ?? [],
      }
      return {
        ...state,
        currentUser: mappedUser,
        settings: {
          ...state.settings,
          schoolName: user.school.name || state.settings.schoolName,
        },
      }
    }

    case 'HYDRATE_FROM_API': {
      return {
        ...state,
        ...action.payload,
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
  const [authStatus, setAuthStatus] = useState<AuthStatus>(() =>
    getAuthToken() ? 'loading' : 'unauthenticated',
  )
  const [authError, setAuthError] = useState<string | null>(null)
  const [authenticatedUser, setAuthenticatedUser] = useState<PublicUser | null>(null)
  const [dataStatus, setDataStatus] = useState<DataStatus>('idle')
  const [dataError, setDataError] = useState<string | null>(null)
  const hydrationSeqRef = useRef(0)

  const hydrateFromBackend = useCallback(async (user: PublicUser) => {
    const seq = ++hydrationSeqRef.current
    setDataStatus('loading')
    setDataError(null)
    const todayStr = getTodayDateString()

    try {
      const isVolunteer = user.role === 'volunteer'
      const isLead = user.role === 'teacher' && user.isAuthorisedSchoolLead

      const [
        _overview,
        teachersRes,
        dutiesRes,
        _reportsRes,
        studentsRes,
        settingsRes,
        teacherAttRes,
      ] = await Promise.all([
        fetchOverview().catch(() => null),
        !isVolunteer ? fetchTeachers().catch(() => null) : Promise.resolve(null),
        fetchExternalDuties().catch(() => null),
        fetchActivityReports().catch(() => null),
        !isVolunteer ? fetchStudents().catch(() => null) : Promise.resolve(null),
        isLead ? fetchSchoolSettings().catch(() => null) : Promise.resolve(null),
        isLead ? fetchSchoolTeacherAttendance(todayStr).catch(() => null) : Promise.resolve(null),
      ])

      if (seq !== hydrationSeqRef.current) return

      const patch: Partial<SaarthiState> = {}

      if (teachersRes?.teachers && Array.isArray(teachersRes.teachers)) {
        patch.teachers = teachersRes.teachers.map((t) => ({
          id: String(t.id ?? ''),
          teacherId: String(t.teacherCode ?? t.teacherId ?? ''),
          name: String(t.name ?? ''),
          subjects: Array.isArray(t.subjects) ? t.subjects.map(String) : [],
          isSchoolLead: Boolean(t.isAuthorisedSchoolLead ?? t.isSchoolLead),
          assignedClasses: Array.isArray(t.assignedClasses) ? t.assignedClasses.map(String) : [],
          contactNumber: String(t.contactNumber ?? ''),
          email: String(t.email ?? ''),
        }))
      }

      if (dutiesRes?.activities && Array.isArray(dutiesRes.activities)) {
        patch.activities = dutiesRes.activities.map((a) => ({
          id: String(a.id ?? ''),
          title: String(a.title ?? ''),
          organisingInstitution: String(a.organisingInstitution ?? ''),
          purpose: String(a.purpose ?? ''),
          location: String(a.location ?? ''),
          startDate: String(a.startDate ?? '').slice(0, 10),
          endDate: String(a.endDate ?? '').slice(0, 10),
          status: (String(a.status ?? 'submitted').toLowerCase() as ExternalActivity['status']),
          submittedBy: String(a.submittedByName ?? a.submittedBy ?? ''),
          submittedAt: String(a.submittedAt ?? ''),
          assignedTeacherIds: Array.isArray(a.assignedTeacherIds)
            ? a.assignedTeacherIds.map(String)
            : [],
        }))
      }

      if (!isVolunteer && studentsRes?.students && Array.isArray(studentsRes.students)) {
        patch.students = studentsRes.students.map((s) => ({
          id: String(s.id ?? ''),
          studentId: String(s.studentCode ?? s.studentId ?? ''),
          name: String(s.name ?? ''),
          class: String(s.className ?? s.class ?? ''),
          section: String(s.section ?? ''),
          gender: (String(s.gender ?? 'Other') as Student['gender']),
          dob: String(s.dob ?? '').slice(0, 10),
          guardianName: String(s.guardianName ?? ''),
          contactNumber: String(s.contactNumber ?? ''),
          enrolmentStatus: (
            String(s.enrolmentStatus ?? 'enrolled')
              .toLowerCase()
              .replace('_', '-') as Student['enrolmentStatus']
          ),
          dropouts: Array.isArray(s.dropouts) ? (s.dropouts as Student['dropouts']) : [],
          followUps: Array.isArray(s.followUps) ? (s.followUps as Student['followUps']) : [],
          reEnrolments: Array.isArray(s.reEnrolments)
            ? (s.reEnrolments as Student['reEnrolments'])
            : [],
        }))
      }

      if (isLead && settingsRes?.settings) {
        patch.settings = settingsRes.settings
      }

      if (isLead && teacherAttRes?.entries && Array.isArray(teacherAttRes.entries)) {
        patch.teacherAttendance = {
          [todayStr]: teacherAttRes.entries.map((e) => ({
            id: String(e.id ?? ''),
            teacherId: String(e.teacherId ?? ''),
            date: String(e.date ?? todayStr).slice(0, 10),
            status: (
              String(e.status ?? 'present')
                .toLowerCase()
                .replace('_', '-') as TeacherAttendanceEntry['status']
            ),
            recordedBy: String(e.recordedByName ?? e.recordedBy ?? user.name),
          })),
        }
      }

      dispatch({ type: 'HYDRATE_FROM_API', payload: patch })
      setDataStatus('ready')
    } catch (err) {
      if (seq !== hydrationSeqRef.current) return
      setDataStatus('error')
      setDataError(err instanceof Error ? err.message : 'Failed to load school data')
    }
  }, [])

  const refreshData = useCallback(async () => {
    if (!authenticatedUser) return
    await hydrateFromBackend(authenticatedUser)
  }, [authenticatedUser, hydrateFromBackend])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      return
    }

    let cancelled = false
    fetchCurrentUser()
      .then((user) => {
        if (cancelled) return
        setAuthenticatedUser(user)
        dispatch({ type: 'SET_AUTHENTICATED_USER', payload: user })
        setAuthError(null)
        setAuthStatus('authenticated')
        void hydrateFromBackend(user)
      })
      .catch((err) => {
        if (cancelled) return
        clearAuthToken()
        setAuthenticatedUser(null)
        setAuthStatus('unauthenticated')
        if (err instanceof ApiError && err.status !== 401) {
          setAuthError(err.message)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const login = async (email: string, password: string): Promise<ActionResult> => {
    setAuthError(null)
    try {
      const response = await loginWithEmailPassword(email, password)
      setAuthenticatedUser(response.user)
      dispatch({ type: 'SET_AUTHENTICATED_USER', payload: response.user })
      setAuthStatus('authenticated')
      void hydrateFromBackend(response.user)
      return { success: true }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.'
      setAuthError(message)
      return { success: false, error: message }
    }
  }

  const logout = () => {
    hydrationSeqRef.current += 1
    clearAuthToken()
    setAuthenticatedUser(null)
    setAuthError(null)
    setDataStatus('idle')
    setDataError(null)
    setAuthStatus('unauthenticated')
  }

  const switchUserContext = (userId: string) => {
    if (authenticatedUser || getAuthToken()) {
      return
    }
    dispatch({ type: 'SWITCH_USER', payload: { userId } })
  }

  const runBackendMutation = async (
    fn: () => Promise<unknown>,
    onSuccessLocal?: () => void,
  ): Promise<ActionResult> => {
    setDataError(null)
    try {
      await fn()
      onSuccessLocal?.()
      await refreshData()
      return { success: true }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Request failed'
      setDataError(message)
      return { success: false, error: message }
    }
  }

  const recordStudentAttendance = async (
    date: string,
    records: Omit<StudentAttendanceEntry, 'id'>[],
    isLeadOverride?: boolean,
  ): Promise<ActionResult> => {
    if (state.currentUser.category === 'volunteer') {
      return { success: false, error: 'Volunteers cannot record student attendance.' }
    }
    const existingIds = new Set(
      (state.studentAttendance[date] || []).map((entry) => entry.studentId),
    )
    const localUpdate = () =>
      dispatch({
        type: 'RECORD_STUDENT_ATTENDANCE',
        payload: { date, records, isLeadOverride },
      })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    return runBackendMutation(
      () =>
        postStudentAttendance({
          date,
          records: records.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            isExisting: existingIds.has(r.studentId),
          })),
          isLeadOverride,
        }),
      localUpdate,
    )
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
    const localUpdate = () => dispatch({ type: 'RECORD_DROPOUT', payload })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(() => postDropout(studentId, data), localUpdate)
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
    const localUpdate = () => dispatch({ type: 'UPDATE_DROPOUT_REASON', payload })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(
      () => patchDropoutReason(studentId, dropoutRecordId, data),
      localUpdate,
    )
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
    const localUpdate = () => dispatch({ type: 'RECORD_FOLLOW_UP', payload })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(() => postFollowUp(studentId, data), localUpdate)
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
    const localUpdate = () => dispatch({ type: 'RECORD_RE_ENROLMENT', payload })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(() => postReEnrolment(studentId, data), localUpdate)
    return { success: true }
  }

  const recordTeacherAttendance = async (
    date: string,
    records: Omit<TeacherAttendanceEntry, 'id'>[],
  ): Promise<ActionResult> => {
    if (state.currentUser.category === 'volunteer') {
      return { success: false, error: 'Volunteers cannot record teacher attendance.' }
    }
    const existingIds = new Set(
      (state.teacherAttendance[date] || []).map((entry) => entry.teacherId),
    )
    const localUpdate = () =>
      dispatch({
        type: 'RECORD_TEACHER_ATTENDANCE',
        payload: { date, records },
      })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    return runBackendMutation(
      () =>
        postTeacherAttendance({
          date,
          records: records.map((r) => ({
            teacherId: r.teacherId,
            status: r.status,
            isExisting: existingIds.has(r.teacherId),
          })),
        }),
      localUpdate,
    )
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
    const localUpdate = () =>
      dispatch({
        type: 'RECORD_LEAVE',
        payload: data,
      })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(
      () =>
        postTeacherLeave(data.teacherId, {
          startDate: data.startDate,
          endDate: data.endDate,
          leaveType: data.leaveType,
          reason: data.reason,
        }),
      localUpdate,
    )
    return { success: true }
  }

  const submitExternalActivity = (
    activity: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>,
  ): ActionResult => {
    const error = validateSubmitExternalActivity(state, activity)
    if (error) return { success: false, error }
    const localUpdate = () =>
      dispatch({
        type: 'SUBMIT_EXTERNAL_ACTIVITY',
        payload: activity,
      })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(
      () =>
        postExternalDuty({
          title: activity.title,
          organisingInstitution: activity.organisingInstitution,
          purpose: activity.purpose,
          location: activity.location,
          startDate: activity.startDate,
          endDate: activity.endDate,
        }),
      localUpdate,
    )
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
    const localUpdate = () =>
      dispatch({
        type: 'CONFIRM_TEACHER_ASSIGNMENTS',
        payload: { activityId, teacherIds, overrideOptions },
      })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(
      () =>
        postExternalDutyAssignments(activityId, {
          teacherIds,
          staffingOverrideReason: overrideOptions?.staffingReason,
          conflictOverrideReason: overrideOptions?.conflictReason,
        }),
      localUpdate,
    )
    return { success: true }
  }

  const updateSettings = (newSettings: Partial<SchoolSettings>): ActionResult => {
    const error = validateUpdateSettings(state, newSettings)
    if (error) return { success: false, error }
    const localUpdate = () =>
      dispatch({
        type: 'UPDATE_SETTINGS',
        payload: newSettings,
      })
    if (!authenticatedUser) {
      localUpdate()
      return { success: true }
    }
    void runBackendMutation(() => patchSchoolSettings(newSettings), localUpdate)
    return { success: true }
  }

  const createStudent = async (
    data: Parameters<typeof postStudent>[0],
  ): Promise<ActionResult> => {
    if (state.currentUser.category === 'volunteer') {
      return { success: false, error: 'Volunteers cannot create student records.' }
    }
    return runBackendMutation(() => postStudent(data))
  }

  const updateStudent = async (
    studentId: string,
    data: Parameters<typeof patchStudent>[1],
  ): Promise<ActionResult> => {
    if (state.currentUser.category === 'volunteer') {
      return { success: false, error: 'Volunteers cannot update student records.' }
    }
    return runBackendMutation(() => patchStudent(studentId, data))
  }

  const createTeacher = async (
    data: Parameters<typeof postTeacher>[0],
  ): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can create teachers.' }
    }
    return runBackendMutation(() => postTeacher(data))
  }

  const updateTeacher = async (
    teacherId: string,
    data: Parameters<typeof patchTeacher>[1],
  ): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can update teachers.' }
    }
    return runBackendMutation(() => patchTeacher(teacherId, data))
  }

  const updateTeacherAssignedClasses = async (
    teacherId: string,
    assignedClasses: string[],
  ): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can update assigned classes.' }
    }
    return runBackendMutation(() => patchTeacherAssignedClasses(teacherId, assignedClasses))
  }

  const updateTeacherLeadStatus = async (
    teacherId: string,
    isAuthorisedSchoolLead: boolean,
  ): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can update lead status.' }
    }
    return runBackendMutation(() => patchTeacherLeadStatus(teacherId, isAuthorisedSchoolLead))
  }

  const createActivityReport = async (
    data: Parameters<typeof postActivityReport>[0],
  ): Promise<ActionResult> => {
    return runBackendMutation(() => postActivityReport(data))
  }

  const updateActivityReport = async (
    id: string,
    data: Parameters<typeof patchActivityReport>[1],
  ): Promise<ActionResult> => {
    return runBackendMutation(() => patchActivityReport(id, data))
  }

  const reviewActivityReport = async (
    id: string,
    data: Parameters<typeof postActivityReportReview>[1],
  ): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can review activity reports.' }
    }
    return runBackendMutation(() => postActivityReportReview(id, data))
  }

  const publishExternalDuty = async (id: string): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can publish external duties.' }
    }
    return runBackendMutation(() => postExternalDutyPublish(id))
  }

  const cancelExternalDuty = async (id: string): Promise<ActionResult> => {
    if (!isSchoolLead(state.currentUser)) {
      return { success: false, error: 'Only an Authorised School Lead can cancel external duties.' }
    }
    return runBackendMutation(() => postExternalDutyCancel(id))
  }

  const value: SaarthiContextValue = {
    ...state,
    authStatus,
    authError,
    authenticatedUser,
    dataStatus,
    dataError,
    refreshData,
    login,
    logout,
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
    createStudent,
    updateStudent,
    createTeacher,
    updateTeacher,
    updateTeacherAssignedClasses,
    updateTeacherLeadStatus,
    createActivityReport,
    updateActivityReport,
    reviewActivityReport,
    publishExternalDuty,
    cancelExternalDuty,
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

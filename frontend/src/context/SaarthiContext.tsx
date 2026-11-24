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
import { isValidReEnrolmentDate } from '@/lib/calculations'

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
  ) => void
  updateDropoutReason: (
    studentId: string,
    dropoutRecordId: string,
    data: {
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    },
  ) => void
  recordFollowUp: (
    studentId: string,
    data: {
      dropoutRecordId?: string
      date: string
      responsibleStaff: string
      actionTaken: string
      outcome: FollowUpOutcome
      notes?: string
    },
  ) => void
  recordReEnrolment: (
    studentId: string,
    data: {
      reEnrolmentDate: string
      notes?: string
    },
  ) => { success: boolean; error?: string }
  recordTeacherAttendance: (
    date: string,
    records: Omit<TeacherAttendanceEntry, 'id'>[],
  ) => void
  submitExternalActivity: (
    activity: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>,
  ) => void
  confirmTeacherAssignments: (
    activityId: string,
    teacherIds: string[],
    overrideOptions?: { staffingReason?: string; conflictReason?: string },
  ) => { success: boolean; warnings?: string[] }
  updateSettings: (newSettings: Partial<SchoolSettings>) => void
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

// ─── Reducer ──────────────────────────────────────────────────────────────────

function saarthiReducer(state: SaarthiState, action: Action): SaarthiState {
  switch (action.type) {
    case 'SWITCH_USER': {
      const targetUser = MOCK_USERS.find((u) => u.id === action.payload.userId)
      if (!targetUser) return state
      return { ...state, currentUser: targetUser }
    }

    case 'RECORD_STUDENT_ATTENDANCE': {
      const { date, records, isLeadOverride } = action.payload
      const existingEntries = state.studentAttendance[date] || []
      const existingMap = new Map(existingEntries.map((e) => [e.studentId, e]))

      const nowIso = new Date().toISOString()
      const isSameDay = date === nowIso.slice(0, 10)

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
      const { studentId, dropoutDate, reasonCategory, verificationStatus, notes } = action.payload
      const nowIso = new Date().toISOString()

      const newDropoutId = `do-${Date.now()}`
      const initialAudit: ReasonAuditEntry = {
        id: `aud-${Date.now()}-1`,
        previousReason: 'unknown',
        updatedReason: reasonCategory,
        previousVerification: 'reported',
        updatedVerification: verificationStatus,
        changedBy: state.currentUser.name,
        changedAt: nowIso,
        notes: notes || 'Initial recorded dropout reason',
      }

      const newDropoutRecord: DropoutRecord = {
        id: newDropoutId,
        studentId,
        dropoutDate,
        reasonCategory,
        verificationStatus,
        recordedBy: state.currentUser.name,
        notes,
        auditHistory: [initialAudit],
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
      const { studentId, dropoutRecordId, date, responsibleStaff, actionTaken, outcome, notes } =
        action.payload

      const newFollowUp: FollowUpRecord = {
        id: `fu-${Date.now()}`,
        studentId,
        dropoutRecordId,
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
      const { date, records } = action.payload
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

    case 'SUBMIT_EXTERNAL_ACTIVITY': {
      const nowIso = new Date().toISOString()
      const newActivity: ExternalActivity = {
        ...action.payload,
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
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload,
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
  ) => {
    dispatch({
      type: 'RECORD_DROPOUT',
      payload: { studentId, ...data },
    })
  }

  const updateDropoutReason = (
    studentId: string,
    dropoutRecordId: string,
    data: {
      reasonCategory: DropoutReasonCategory
      verificationStatus: VerificationStatus
      notes?: string
    },
  ) => {
    dispatch({
      type: 'UPDATE_DROPOUT_REASON',
      payload: { studentId, dropoutRecordId, ...data },
    })
  }

  const recordFollowUp = (
    studentId: string,
    data: {
      dropoutRecordId?: string
      date: string
      responsibleStaff: string
      actionTaken: string
      outcome: FollowUpOutcome
      notes?: string
    },
  ) => {
    dispatch({
      type: 'RECORD_FOLLOW_UP',
      payload: { studentId, ...data },
    })
  }

  const recordReEnrolment = (
    studentId: string,
    data: {
      reEnrolmentDate: string
      notes?: string
    },
  ): { success: boolean; error?: string } => {
    const student = state.students.find((s) => s.id === studentId)
    if (!student) return { success: false, error: 'Student not found.' }

    if (student.dropouts.length > 0) {
      const latestDropout = student.dropouts[student.dropouts.length - 1]
      if (!isValidReEnrolmentDate(data.reEnrolmentDate, latestDropout.dropoutDate)) {
        return {
          success: false,
          error: `Re-enrolment date (${data.reEnrolmentDate}) must be on or after the dropout date (${latestDropout.dropoutDate}).`,
        }
      }
    }

    dispatch({
      type: 'RECORD_RE_ENROLMENT',
      payload: { studentId, ...data },
    })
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

  const submitExternalActivity = (
    activity: Omit<ExternalActivity, 'id' | 'status' | 'submittedAt' | 'assignedTeacherIds'>,
  ) => {
    dispatch({
      type: 'SUBMIT_EXTERNAL_ACTIVITY',
      payload: activity,
    })
  }

  const confirmTeacherAssignments = (
    activityId: string,
    teacherIds: string[],
    overrideOptions?: { staffingReason?: string; conflictReason?: string },
  ): { success: boolean; warnings?: string[] } => {
    dispatch({
      type: 'CONFIRM_TEACHER_ASSIGNMENTS',
      payload: { activityId, teacherIds, overrideOptions },
    })
    return { success: true }
  }

  const updateSettings = (newSettings: Partial<SchoolSettings>) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: newSettings,
    })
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

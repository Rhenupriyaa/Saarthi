// Calculation utilities — Saarthi
// Cites: spec.md FR-022, FR-023, FR-120, FR-121

import { subDays, isWithinInterval, parseISO, isAfter, eachDayOfInterval, format } from 'date-fns'

/**
 * Returns today's local calendar date as YYYY-MM-DD (no UTC shift).
 */
export function getTodayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

/**
 * Returns the first day of the current local month.
 */
export function getCurrentMonthStartDate(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1)
}
import type { StudentAttendanceEntry } from '@/types/student'
import type { SchoolSettings, StaffingCalculation } from '@/types/common'
import type { TeacherAttendanceEntry, LeaveRecord, TeacherAssignment } from '@/types/teacher'

/**
 * Matches an active UserContext (e.g. 'u-lead' / 'u-teacher') to their Teacher directory record.
 */
export function resolveTeacherForUser<T extends { id: string; name: string }>(
  user: { id: string; name: string; category: string },
  teachers: T[],
): T | null {
  if (user.category !== 'teacher') return null
  const lowerName = user.name.toLowerCase()
  return (
    teachers.find((t) => t.id === user.id || t.name.toLowerCase() === lowerName) ?? null
  )
}

// ─── Student Absence Alert ───────────────────────────────────────────────────

export interface AbsenceAlertResult {
  hasAlert: boolean
  consecutiveCount: number
  rollingCount: number
}

/**
 * Determines whether a student triggers an irregular-attendance alert.
 * Alert = 3 consecutive recorded absences OR 5 total absences in a rolling 30-day window.
 * Never declares dropout. Only prompts follow-up. (spec FR-022, FR-023)
 */
export function calculateStudentAbsenceAlert(
  studentId: string,
  allEntries: StudentAttendanceEntry[],
  settings: SchoolSettings,
): AbsenceAlertResult {
  const entries = allEntries
    .filter((e) => e.studentId === studentId)
    .sort((a, b) => a.date.localeCompare(b.date))

  const consecutiveCount = countConsecutiveAbsences(entries)
  const rollingCount = countRollingAbsences(entries, settings.irregularAbsenceRollingWindowDays)

  const hasAlert =
    consecutiveCount >= settings.irregularAbsenceConsecutiveDays ||
    rollingCount >= settings.irregularAbsenceRollingDays

  return { hasAlert, consecutiveCount, rollingCount }
}

/**
 * Returns true if the status represents an absence from school.
 * Per spec FR-022 and clarification Q1, irregular-attendance alert logic
 * does not distinguish between excused and unexcused absences.
 */
function isRecordedAbsence(status: StudentAttendanceEntry['status']): boolean {
  return status === 'absent' || status === 'excused'
}

function countConsecutiveAbsences(entries: StudentAttendanceEntry[]): number {
  let max = 0
  let current = 0
  for (const entry of entries) {
    if (isRecordedAbsence(entry.status)) {
      current++
      if (current > max) max = current
    } else {
      current = 0
    }
  }
  return max
}

function countRollingAbsences(entries: StudentAttendanceEntry[], windowDays: number): number {
  if (entries.length === 0) return 0
  const today = new Date()
  const windowStart = subDays(today, windowDays)
  return entries.filter((e) => {
    if (!isRecordedAbsence(e.status)) return false
    try {
      const d = parseISO(e.date)
      return isWithinInterval(d, { start: windowStart, end: today })
    } catch {
      return false
    }
  }).length
}

// ─── Teacher On-Site Headcount ────────────────────────────────────────────────

/**
 * Computes how many teachers are available on-site for a given date.
 * Accounts for external duty assignments, leave records, and absent statuses.
 * (spec FR-120, FR-121, FR-122)
 */
export function calculateTeacherAvailability(
  date: string, // YYYY-MM-DD
  totalTeachers: number,
  attendanceEntries: TeacherAttendanceEntry[],
  leaves: LeaveRecord[],
  assignments: TeacherAssignment[],
  confirmedActivityDates: Map<string, { startDate: string; endDate: string }>,
  settings: SchoolSettings,
): StaffingCalculation {
  const dateObj = parseISO(date)

  // Teachers explicitly on external-duty status
  const onDutyFromAttendance = new Set(
    attendanceEntries
      .filter((e) => e.date === date && e.status === 'external-duty')
      .map((e) => e.teacherId),
  )

  // Teachers confirmed for an activity that covers this date
  const onDutyFromAssignments = new Set<string>()
  for (const assignment of assignments) {
    const activityDates = confirmedActivityDates.get(assignment.activityId)
    if (!activityDates) continue
    try {
      const start = parseISO(activityDates.startDate)
      const end = parseISO(activityDates.endDate)
      if (isWithinInterval(dateObj, { start, end })) {
        onDutyFromAssignments.add(assignment.teacherId)
      }
    } catch {
      // skip malformed dates
    }
  }

  const onExternalDutyIds = new Set([...onDutyFromAttendance, ...onDutyFromAssignments])

  // Teachers on leave
  const onLeaveIds = new Set(
    leaves
      .filter((l) => {
        try {
          const start = parseISO(l.startDate)
          const end = parseISO(l.endDate)
          return isWithinInterval(dateObj, { start, end })
        } catch {
          return false
        }
      })
      .map((l) => l.teacherId),
  )

  // Teachers absent (but not counted in duty or leave)
  const absentIds = new Set(
    attendanceEntries
      .filter(
        (e) =>
          e.date === date &&
          e.status === 'absent' &&
          !onExternalDutyIds.has(e.teacherId) &&
          !onLeaveIds.has(e.teacherId),
      )
      .map((e) => e.teacherId),
  )

  const onExternalDuty = onExternalDutyIds.size
  const onLeave = onLeaveIds.size
  const absent = absentIds.size
  const presentOnSite = Math.max(0, totalTeachers - onExternalDuty - onLeave - absent)
  const deficitCount = Math.max(0, settings.minimumStaffingHeadcount - presentOnSite)

  return {
    date,
    totalTeachers,
    presentOnSite,
    onExternalDuty,
    onLeave,
    absent,
    isStaffingWarningTriggered: presentOnSite < settings.minimumStaffingHeadcount,
    deficitCount,
  }
}

// ─── Scheduling Conflict Detection ───────────────────────────────────────────

/**
 * Returns true if the teacher is already confirmed for another activity
 * whose dates overlap the proposed range. (spec FR-106)
 */
export function detectTeacherConflict(
  teacherId: string,
  proposedStart: string,
  proposedEnd: string,
  existingAssignments: TeacherAssignment[],
  confirmedActivityDates: Map<string, { startDate: string; endDate: string }>,
): boolean {
  const pStart = parseISO(proposedStart)
  const pEnd = parseISO(proposedEnd)

  return existingAssignments
    .filter((a) => a.teacherId === teacherId)
    .some((a) => {
      const existing = confirmedActivityDates.get(a.activityId)
      if (!existing) return false
      try {
        const eStart = parseISO(existing.startDate)
        const eEnd = parseISO(existing.endDate)
        // Overlaps when proposed starts on/before existing ends AND existing starts on/before proposed ends
        return !isAfter(pStart, eEnd) && !isAfter(eStart, pEnd)
      } catch {
        return false
      }
    })
}

/**
 * Enumerates YYYY-MM-DD strings across [startDate, endDate], safely capped at 90 days.
 */
export function getActivityDateRange(startDate: string, endDate: string): string[] {
  try {
    const start = parseISO(startDate)
    const end = parseISO(endDate)
    if (isAfter(start, end)) return [startDate]
    const days = eachDayOfInterval({ start, end }).slice(0, 90)
    return days.map((d) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    })
  } catch {
    return [startDate]
  }
}

// ─── Re-enrolment date validation ────────────────────────────────────────────

/**
 * Validates that a re-enrolment date is strictly after the most recent dropout date.
 * (spec FR-051)
 */
export function isValidReEnrolmentDate(
  reEnrolmentDate: string,
  lastDropoutDate: string | undefined,
): boolean {
  if (!lastDropoutDate) return false
  try {
    return parseISO(reEnrolmentDate) > parseISO(lastDropoutDate)
  } catch {
    return false
  }
}

/**
 * The dropout with the latest dropoutDate.
 * Date order is used, not the position of the record in the array. (spec FR-051)
 */
export function getChronologicallyLatestDropout<T extends { dropoutDate: string }>(
  records: T[],
): T | null {
  if (records.length === 0) return null
  return records.reduce((latest, record) =>
    record.dropoutDate > latest.dropoutDate ? record : latest,
  )
}

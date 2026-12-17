import type { StudentAttendanceStatus } from '@prisma/client'
import { formatDateOnly, getLocalTodayDateOnly, subtractDaysDateOnly } from '../../utils/dates.js'

export interface AlertThresholds {
  irregularAbsenceConsecutiveDays: number
  irregularAbsenceRollingDays: number
  irregularAbsenceRollingWindowDays: number
}

export interface AttendancePoint {
  date: Date
  status: StudentAttendanceStatus
}

export interface AbsenceAlertResult {
  hasAlert: boolean
  consecutiveCount: number
  rollingCount: number
  consecutiveThreshold: number
  rollingThreshold: number
  rollingWindowDays: number
  triggeredBy: Array<'consecutive' | 'rolling'>
}

export function isRecordedAbsence(status: StudentAttendanceStatus): boolean {
  return status === 'ABSENT' || status === 'EXCUSED'
}

/**
 * Alerts are prompts for follow-up only and never mutate enrolment status.
 * Consecutive absences are counted across recorded attendance entries; rolling
 * absences are counted within the inclusive window ending on asOfDate.
 */
export function calculateAbsenceAlert(
  entries: AttendancePoint[],
  thresholds: AlertThresholds,
  asOfDate: string = getLocalTodayDateOnly(),
): AbsenceAlertResult {
  const sorted = entries
    .map((entry) => ({
      date: formatDateOnly(entry.date),
      status: entry.status,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))

  let consecutiveCount = 0
  let currentRun = 0
  for (const entry of sorted) {
    if (isRecordedAbsence(entry.status)) {
      currentRun += 1
      if (currentRun > consecutiveCount) consecutiveCount = currentRun
    } else {
      currentRun = 0
    }
  }

  const windowStart = subtractDaysDateOnly(asOfDate, thresholds.irregularAbsenceRollingWindowDays)
  const rollingCount = sorted.filter(
    (entry) =>
      isRecordedAbsence(entry.status) &&
      entry.date >= windowStart &&
      entry.date <= asOfDate,
  ).length

  const triggeredBy: Array<'consecutive' | 'rolling'> = []
  if (consecutiveCount >= thresholds.irregularAbsenceConsecutiveDays) {
    triggeredBy.push('consecutive')
  }
  if (rollingCount >= thresholds.irregularAbsenceRollingDays) {
    triggeredBy.push('rolling')
  }

  return {
    hasAlert: triggeredBy.length > 0,
    consecutiveCount,
    rollingCount,
    consecutiveThreshold: thresholds.irregularAbsenceConsecutiveDays,
    rollingThreshold: thresholds.irregularAbsenceRollingDays,
    rollingWindowDays: thresholds.irregularAbsenceRollingWindowDays,
    triggeredBy,
  }
}

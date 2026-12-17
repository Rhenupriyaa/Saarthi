import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { formatDateOnly, getLocalTodayDateOnly } from '../../utils/dates.js'
import { assertSchoolQueryMatch } from '../teachers/teacher.access.js'
import { calculateAbsenceAlert } from '../students/alert.utils.js'
import {
  API_ATTENDANCE_STATUSES,
  API_ENROLMENT_STATUSES,
  API_FOLLOW_UP_OUTCOMES,
  TO_PRISMA_ATTENDANCE,
  TO_PRISMA_DROPOUT_REASON,
  TO_PRISMA_VERIFICATION,
  toApiDropoutReason,
  toApiFollowUpOutcome,
  toApiVerificationStatus,
} from '../students/student.constants.js'
import {
  serializeStudentSummary,
  studentSummarySelect,
  summarizeAttendance,
} from '../students/student.serializers.js'
import { getSchoolAlertThresholds } from '../students/student.settings.js'
import type { StudentReportQuery } from './report.schemas.js'
import {
  buildDateFilter,
  buildPagination,
  buildReportStudentWhere,
  countBy,
  paginateItems,
  roundRate,
  toCsv,
  type CsvColumn,
} from './report.utils.js'

export async function getStudentReport(
  user: AuthenticatedUser,
  query: StudentReportQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()
  const thresholds = await getSchoolAlertThresholds(schoolId)

  const statusValue = query.status
  const attendanceStatusFilter =
    query.attendanceStatus ??
    (statusValue &&
    (API_ATTENDANCE_STATUSES as readonly string[]).includes(statusValue)
      ? (statusValue as (typeof API_ATTENDANCE_STATUSES)[number])
      : undefined)
  const enrolmentStatusFilter =
    query.enrolmentStatus ??
    (statusValue &&
    (API_ENROLMENT_STATUSES as readonly string[]).includes(statusValue)
      ? (statusValue as (typeof API_ENROLMENT_STATUSES)[number])
      : undefined)

  const studentWhere = buildReportStudentWhere(user, {
    className: query.className,
    section: query.section,
    enrolmentStatus: enrolmentStatusFilter,
  })

  const students = await prisma.student.findMany({
    where: studentWhere,
    select: {
      ...studentSummarySelect,
      attendanceEntries: {
        select: { date: true, status: true },
        orderBy: { date: 'asc' },
      },
    },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { name: 'asc' }],
  })

  const studentIds = students.map((student) => student.id)
  const dateFilter = buildDateFilter(query.from, query.to)
  const prismaAttendanceStatusFilter = attendanceStatusFilter
    ? TO_PRISMA_ATTENDANCE[attendanceStatusFilter]
    : undefined

  const dropoutWhere: Prisma.DropoutRecordWhereInput = {
    schoolId,
    studentId: { in: studentIds },
    ...(dateFilter ? { dropoutDate: dateFilter } : {}),
    ...(query.dropoutReason
      ? { reasonCategory: TO_PRISMA_DROPOUT_REASON[query.dropoutReason] }
      : {}),
    ...(query.verificationStatus
      ? { verificationStatus: TO_PRISMA_VERIFICATION[query.verificationStatus] }
      : {}),
  }
  const [dropouts, reEnrolments, followUps] = await Promise.all([
    prisma.dropoutRecord.findMany({
      where: dropoutWhere,
      select: {
        id: true,
        studentId: true,
        dropoutDate: true,
        reasonCategory: true,
        verificationStatus: true,
      },
      orderBy: { dropoutDate: 'desc' },
    }),
    prisma.reEnrolmentRecord.findMany({
      where: {
        schoolId,
        studentId: { in: studentIds },
        ...(dateFilter ? { reEnrolmentDate: dateFilter } : {}),
      },
      select: { id: true, studentId: true, reEnrolmentDate: true },
      orderBy: { reEnrolmentDate: 'desc' },
    }),
    prisma.followUpRecord.findMany({
      where: {
        schoolId,
        studentId: { in: studentIds },
        ...(dateFilter ? { date: dateFilter } : {}),
      },
      select: { id: true, studentId: true, date: true, outcome: true, promptedBy: true },
      orderBy: { date: 'desc' },
    }),
  ])

  const dropoutsByStudent = new Map<string, number>()
  for (const record of dropouts) {
    dropoutsByStudent.set(
      record.studentId,
      (dropoutsByStudent.get(record.studentId) ?? 0) + 1,
    )
  }
  const reEnrolmentsByStudent = new Map<string, number>()
  for (const record of reEnrolments) {
    reEnrolmentsByStudent.set(
      record.studentId,
      (reEnrolmentsByStudent.get(record.studentId) ?? 0) + 1,
    )
  }
  const followUpsByStudent = new Map<string, number>()
  for (const record of followUps) {
    followUpsByStudent.set(
      record.studentId,
      (followUpsByStudent.get(record.studentId) ?? 0) + 1,
    )
  }

  const attendanceTotals = {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
  }
  const dailyAttendance = new Map<
    string,
    { date: string; present: number; absent: number; late: number; excused: number; total: number }
  >()

  const studentRows = students.map((student) => {
    const allEntries = student.attendanceEntries
    const filteredEntries = allEntries.filter((entry) => {
      const dateOnly = formatDateOnly(entry.date)
      if (query.from && dateOnly < query.from) return false
      if (query.to && dateOnly > query.to) return false
      if (prismaAttendanceStatusFilter) {
        return entry.status === prismaAttendanceStatusFilter
      }
      return true
    })

    const attendanceSummary = summarizeAttendance(filteredEntries)
    attendanceTotals.total += attendanceSummary.total
    attendanceTotals.present += attendanceSummary.present
    attendanceTotals.absent += attendanceSummary.absent
    attendanceTotals.late += attendanceSummary.late
    attendanceTotals.excused += attendanceSummary.excused

    for (const entry of filteredEntries) {
      const date = formatDateOnly(entry.date)
      const day = dailyAttendance.get(date) ?? {
        date,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        total: 0,
      }
      day.total += 1
      if (entry.status === 'PRESENT') day.present += 1
      else if (entry.status === 'ABSENT') day.absent += 1
      else if (entry.status === 'LATE') day.late += 1
      else if (entry.status === 'EXCUSED') day.excused += 1
      dailyAttendance.set(date, day)
    }

    const alert = calculateAbsenceAlert(allEntries, thresholds, today)
    return {
      ...serializeStudentSummary(student),
      attendanceSummary,
      attendanceRate: roundRate(
        attendanceSummary.present + attendanceSummary.late,
        attendanceSummary.total,
      ),
      alert: {
        ...alert,
        asOfDate: today,
      },
      dropoutsInRange: dropoutsByStudent.get(student.id) ?? 0,
      reEnrolmentsInRange: reEnrolmentsByStudent.get(student.id) ?? 0,
      followUpsInRange: followUpsByStudent.get(student.id) ?? 0,
    }
  })

  const enrolledStudents = studentRows.filter(
    (row) => row.enrolmentStatus === 'enrolled',
  ).length
  const droppedOutStudents = studentRows.filter(
    (row) => row.enrolmentStatus === 'dropped-out',
  ).length
  const graduatedStudents = studentRows.filter(
    (row) => row.enrolmentStatus === 'graduated',
  ).length
  const attendanceRate = roundRate(
    attendanceTotals.present + attendanceTotals.late,
    attendanceTotals.total,
  )

  const alertRows = studentRows.filter((row) => row.alert.hasAlert)
  const enrolledAlertRows = alertRows.filter(
    (row) => row.enrolmentStatus === 'enrolled',
  )
  const consecutiveAlerts = alertRows.filter((row) =>
    row.alert.triggeredBy.includes('consecutive'),
  ).length
  const rollingAlerts = alertRows.filter((row) =>
    row.alert.triggeredBy.includes('rolling'),
  ).length

  const dropoutReasonDistribution = Object.entries(
    countBy(dropouts, (record) => toApiDropoutReason(record.reasonCategory)),
  )
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason))

  const verificationDistribution = Object.entries(
    countBy(dropouts, (record) =>
      toApiVerificationStatus(record.verificationStatus),
    ),
  )
    .map(([verificationStatus, count]) => ({ verificationStatus, count }))
    .sort((a, b) => b.count - a.count || a.verificationStatus.localeCompare(b.verificationStatus))

  const reEnrolmentMonthCounts = new Map<string, number>()
  for (const record of reEnrolments) {
    const month = formatDateOnly(record.reEnrolmentDate).slice(0, 7)
    reEnrolmentMonthCounts.set(month, (reEnrolmentMonthCounts.get(month) ?? 0) + 1)
  }
  const reEnrolmentTrend = Array.from(reEnrolmentMonthCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }))

  const followUpCounts = countBy(followUps, (record) =>
    toApiFollowUpOutcome(record.outcome),
  )
  const followUpOutcomeDistribution = API_FOLLOW_UP_OUTCOMES.map((outcome) => ({
    outcome,
    count: followUpCounts[outcome] ?? 0,
  }))

  const currentDropouts = studentRows.filter(
    (row) => row.enrolmentStatus === 'dropped-out',
  ).length

  const payload = {
    schoolId,
    schoolName: user.school.name,
    from: query.from ?? null,
    to: query.to ?? null,
    filters: {
      className: query.className ?? null,
      section: query.section ?? null,
      status: query.status ?? null,
      enrolmentStatus: enrolmentStatusFilter ?? null,
      attendanceStatus: attendanceStatusFilter ?? null,
      dropoutReason: query.dropoutReason ?? null,
      verificationStatus: query.verificationStatus ?? null,
    },
    asOfDate: today,
    thresholds,
    summary: {
      totalStudents: studentRows.length,
      enrolledStudents,
      droppedOutStudents,
      currentDropouts,
      graduatedStudents,
      retentionRate: roundRate(enrolledStudents, studentRows.length),
      attendance: {
        ...attendanceTotals,
        attendanceRate,
      },
      irregularAttendanceAlerts: enrolledAlertRows.length,
      welfareAlerts: {
        asOfDate: today,
        thresholds,
        totalActiveAlerts: alertRows.length,
        activeEnrolledAlerts: enrolledAlertRows.length,
        byTrigger: {
          consecutive: consecutiveAlerts,
          rolling: rollingAlerts,
        },
      },
      dropoutsInRange: dropouts.length,
      reEnrolmentsInRange: reEnrolments.length,
      followUpsInRange: followUps.length,
      dropoutReasonDistribution,
      verificationDistribution,
      reEnrolmentTrend,
      followUpOutcomeDistribution,
      followUpByOutcome: followUpCounts,
    },
    attendanceDaily: Array.from(dailyAttendance.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
  }

  if (query.format === 'csv') {
    const csvColumns: CsvColumn<(typeof studentRows)[number]>[] = [
      { header: 'studentId', value: (row) => row.studentId },
      { header: 'studentCode', value: (row) => row.studentCode },
      { header: 'name', value: (row) => row.name },
      { header: 'className', value: (row) => row.className },
      { header: 'section', value: (row) => row.section },
      { header: 'enrolmentStatus', value: (row) => row.enrolmentStatus },
      { header: 'attendanceTotal', value: (row) => row.attendanceSummary.total },
      { header: 'present', value: (row) => row.attendanceSummary.present },
      { header: 'absent', value: (row) => row.attendanceSummary.absent },
      { header: 'late', value: (row) => row.attendanceSummary.late },
      { header: 'excused', value: (row) => row.attendanceSummary.excused },
      { header: 'attendanceRate', value: (row) => row.attendanceRate ?? '' },
      { header: 'alertConsecutive', value: (row) => row.alert.consecutiveCount },
      { header: 'alertRolling', value: (row) => row.alert.rollingCount },
      { header: 'alertTriggered', value: (row) => row.alert.hasAlert },
      { header: 'dropoutsInRange', value: (row) => row.dropoutsInRange },
      { header: 'reEnrolmentsInRange', value: (row) => row.reEnrolmentsInRange },
      { header: 'followUpsInRange', value: (row) => row.followUpsInRange },
    ]
    return {
      ...payload,
      students: studentRows,
      pagination: buildPagination(1, Math.max(studentRows.length, 1), studentRows.length),
      csv: {
        filename: `student-report-${today}.csv`,
        content: toCsv(csvColumns, studentRows),
      },
    }
  }

  const paged = paginateItems(studentRows, query.page, query.limit)
  return {
    ...payload,
    students: paged.items,
    pagination: paged.pagination,
  }
}

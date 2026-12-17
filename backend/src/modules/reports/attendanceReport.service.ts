import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { formatDateOnly, getLocalTodayDateOnly } from '../../utils/dates.js'
import { assertSchoolQueryMatch } from '../teachers/teacher.access.js'
import { calculateAbsenceAlert } from '../students/alert.utils.js'
import { TO_PRISMA_ATTENDANCE } from '../students/student.constants.js'
import {
  serializeStudentSummary,
  studentSummarySelect,
  summarizeAttendance,
} from '../students/student.serializers.js'
import { getSchoolAlertThresholds } from '../students/student.settings.js'
import type { AttendanceReportQuery } from './report.schemas.js'
import {
  buildPagination,
  buildReportStudentWhere,
  paginateItems,
  roundRate,
  toCsv,
  type CsvColumn,
} from './report.utils.js'

export async function getAttendanceReport(
  user: AuthenticatedUser,
  query: AttendanceReportQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()
  const thresholds = await getSchoolAlertThresholds(schoolId)
  const prismaStatus = query.status
    ? TO_PRISMA_ATTENDANCE[query.status]
    : undefined

  const students = await prisma.student.findMany({
    where: buildReportStudentWhere(user, {
      className: query.className,
      section: query.section,
    }),
    select: {
      ...studentSummarySelect,
      attendanceEntries: {
        select: { date: true, status: true },
        orderBy: { date: 'asc' },
      },
    },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { name: 'asc' }],
  })

  const daily = new Map<
    string,
    { date: string; total: number; present: number; absent: number; late: number; excused: number }
  >()

  const rows = students.map((student) => {
    const filtered = student.attendanceEntries.filter((entry) => {
      const dateOnly = formatDateOnly(entry.date)
      if (query.from && dateOnly < query.from) return false
      if (query.to && dateOnly > query.to) return false
      if (prismaStatus && entry.status !== prismaStatus) return false
      return true
    })
    const attendanceSummary = summarizeAttendance(filtered)
    for (const entry of filtered) {
      const date = formatDateOnly(entry.date)
      const day = daily.get(date) ?? {
        date,
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
      }
      day.total += 1
      if (entry.status === 'PRESENT') day.present += 1
      else if (entry.status === 'ABSENT') day.absent += 1
      else if (entry.status === 'LATE') day.late += 1
      else if (entry.status === 'EXCUSED') day.excused += 1
      daily.set(date, day)
    }
    const alert = calculateAbsenceAlert(
      student.attendanceEntries,
      thresholds,
      today,
    )
    return {
      student: serializeStudentSummary(student),
      attendanceSummary,
      attendanceRate: roundRate(
        attendanceSummary.present + attendanceSummary.late,
        attendanceSummary.total,
      ),
      alert: { ...alert, asOfDate: today },
    }
  })

  const totals = {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
  }
  for (const row of rows) {
    totals.total += row.attendanceSummary.total
    totals.present += row.attendanceSummary.present
    totals.absent += row.attendanceSummary.absent
    totals.late += row.attendanceSummary.late
    totals.excused += row.attendanceSummary.excused
  }
  const attendanceRate = roundRate(totals.present + totals.late, totals.total)

  const alertRows = rows
    .filter((row) => row.alert.hasAlert)
    .map((row) => ({
      studentId: row.student.studentId,
      studentCode: row.student.studentCode,
      name: row.student.name,
      className: row.student.className,
      section: row.student.section,
      alert: row.alert,
    }))

  const payload = {
    schoolId,
    schoolName: user.school.name,
    from: query.from ?? null,
    to: query.to ?? null,
    asOfDate: today,
    filters: {
      className: query.className ?? null,
      section: query.section ?? null,
      status: query.status ?? null,
    },
    thresholds,
    summary: {
      totalStudents: rows.length,
      attendance: {
        ...totals,
        attendanceRate,
      },
      present: totals.present,
      absent: totals.absent,
      late: totals.late,
      excused: totals.excused,
      attendanceRate,
      irregularAttendanceAlerts: alertRows.length,
      absenceAlerts: {
        asOfDate: today,
        thresholds,
        totalActiveAlerts: alertRows.length,
        byTrigger: {
          consecutive: alertRows.filter((row) =>
            row.alert.triggeredBy.includes('consecutive'),
          ).length,
          rolling: alertRows.filter((row) =>
            row.alert.triggeredBy.includes('rolling'),
          ).length,
        },
      },
      daily: Array.from(daily.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    },
    alerts: alertRows,
  }

  if (query.format === 'csv') {
    const flatRows = rows.map((row) => ({
      studentId: row.student.studentId,
      studentCode: row.student.studentCode,
      name: row.student.name,
      className: row.student.className,
      section: row.student.section,
      total: row.attendanceSummary.total,
      present: row.attendanceSummary.present,
      absent: row.attendanceSummary.absent,
      late: row.attendanceSummary.late,
      excused: row.attendanceSummary.excused,
      attendanceRate: row.attendanceRate ?? '',
      consecutiveAbsences: row.alert.consecutiveCount,
      rollingAbsences: row.alert.rollingCount,
      hasAlert: row.alert.hasAlert,
    }))
    const csvColumns: CsvColumn<(typeof flatRows)[number]>[] = [
      { header: 'studentId', value: (row) => row.studentId },
      { header: 'studentCode', value: (row) => row.studentCode },
      { header: 'name', value: (row) => row.name },
      { header: 'className', value: (row) => row.className },
      { header: 'section', value: (row) => row.section },
      { header: 'total', value: (row) => row.total },
      { header: 'present', value: (row) => row.present },
      { header: 'absent', value: (row) => row.absent },
      { header: 'late', value: (row) => row.late },
      { header: 'excused', value: (row) => row.excused },
      { header: 'attendanceRate', value: (row) => row.attendanceRate },
      { header: 'consecutiveAbsences', value: (row) => row.consecutiveAbsences },
      { header: 'rollingAbsences', value: (row) => row.rollingAbsences },
      { header: 'hasAlert', value: (row) => row.hasAlert },
    ]
    return {
      ...payload,
      students: rows,
      pagination: buildPagination(1, Math.max(flatRows.length, 1), flatRows.length),
      csv: {
        filename: `attendance-report-${today}.csv`,
        content: toCsv(csvColumns, flatRows),
      },
    }
  }

  const paged = paginateItems(rows, query.page, query.limit)
  return {
    ...payload,
    students: paged.items,
    pagination: paged.pagination,
  }
}

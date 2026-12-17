import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import { assertSchoolQueryMatch } from '../teachers/teacher.access.js'
import { calculateAbsenceAlert } from '../students/alert.utils.js'
import { toApiFollowUpOutcome } from '../students/student.constants.js'
import type { ReportSummaryQuery } from './report.schemas.js'
import { buildDateFilter, roundRate } from './report.utils.js'

export async function getReportSummary(
  user: AuthenticatedUser,
  query: ReportSummaryQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: {
      id: true,
      name: true,
      minimumStaffingHeadcount: true,
      irregularAbsenceConsecutiveDays: true,
      irregularAbsenceRollingDays: true,
      irregularAbsenceRollingWindowDays: true,
    },
  })
  if (!school) {
    throw new AppError('School not found', 404, 'NOT_FOUND')
  }

  const studentScope: Prisma.StudentWhereInput = {
    schoolId,
    ...(query.className ? { className: query.className } : {}),
    ...(query.section ? { section: query.section } : {}),
  }
  const dateFilter = buildDateFilter(query.from, query.to)
  const attendanceDateFilter = dateFilter ?? {}
  const eventDateFilter = dateFilter ?? {}
  const leaveWhere: Prisma.LeaveRecordWhereInput = {
    schoolId,
    ...(query.from ? { endDate: { gte: parseDateOnly(query.from) } } : {}),
    ...(query.to ? { startDate: { lte: parseDateOnly(query.to) } } : {}),
  }
  const activityRangeWhere: Prisma.ExternalActivityWhereInput = {
    schoolId,
    ...(query.from ? { endDate: { gte: parseDateOnly(query.from) } } : {}),
    ...(query.to ? { startDate: { lte: parseDateOnly(query.to) } } : {}),
  }
  const reportRangeWhere: Prisma.ActivityReportWhereInput = {
    schoolId,
    ...(dateFilter ? { date: dateFilter } : {}),
  }

  const [
    studentsTotal,
    enrolledStudents,
    droppedOutStudents,
    graduatedStudents,
    studentAttendanceGroups,
    dropoutsInRange,
    reEnrolmentsInRange,
    followUpsInRange,
    activeTeachers,
    teacherAttendanceGroups,
    leavePeriods,
    activityGroups,
    upcomingConfirmedActivities,
    assignmentGroups,
    activityReportGroups,
    studentsWithAttendance,
  ] = await Promise.all([
    prisma.student.count({ where: studentScope }),
    prisma.student.count({
      where: { ...studentScope, enrolmentStatus: 'ENROLLED' },
    }),
    prisma.student.count({
      where: { ...studentScope, enrolmentStatus: 'DROPPED_OUT' },
    }),
    prisma.student.count({
      where: { ...studentScope, enrolmentStatus: 'GRADUATED' },
    }),
    prisma.studentAttendanceEntry.groupBy({
      by: ['status'],
      where: {
        schoolId,
        ...(dateFilter ? { date: attendanceDateFilter } : {}),
        student: { is: studentScope },
      },
      _count: { _all: true },
    }),
    prisma.dropoutRecord.count({
      where: {
        schoolId,
        ...(dateFilter ? { dropoutDate: eventDateFilter } : {}),
        student: { is: studentScope },
      },
    }),
    prisma.reEnrolmentRecord.count({
      where: {
        schoolId,
        ...(dateFilter ? { reEnrolmentDate: eventDateFilter } : {}),
        student: { is: studentScope },
      },
    }),
    prisma.followUpRecord.findMany({
      where: {
        schoolId,
        ...(dateFilter ? { date: eventDateFilter } : {}),
        student: { is: studentScope },
      },
      select: { outcome: true },
    }),
    prisma.teacherProfile.count({
      where: { schoolId, user: { isActive: true } },
    }),
    prisma.teacherAttendanceEntry.groupBy({
      by: ['status'],
      where: {
        schoolId,
        ...(dateFilter ? { date: attendanceDateFilter } : {}),
      },
      _count: { _all: true },
    }),
    prisma.leaveRecord.count({ where: leaveWhere }),
    prisma.externalActivity.groupBy({
      by: ['status'],
      where: activityRangeWhere,
      _count: { _all: true },
    }),
    prisma.externalActivity.count({
      where: {
        schoolId,
        status: 'CONFIRMED',
        endDate: { gte: parseDateOnly(today) },
      },
    }),
    prisma.teacherAssignment.groupBy({
      by: ['status'],
      where: { schoolId, activity: { is: activityRangeWhere } },
      _count: { _all: true },
    }),
    prisma.activityReport.groupBy({
      by: ['status'],
      where: reportRangeWhere,
      _count: { _all: true },
    }),
    prisma.student.findMany({
      where: studentScope,
      select: {
        attendanceEntries: {
          select: { date: true, status: true },
          orderBy: { date: 'asc' },
        },
      },
    }),
  ])

  const attendance = {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    attendanceRate: null as number | null,
  }
  for (const group of studentAttendanceGroups) {
    const count = group._count._all
    attendance.total += count
    if (group.status === 'PRESENT') attendance.present += count
    else if (group.status === 'ABSENT') attendance.absent += count
    else if (group.status === 'LATE') attendance.late += count
    else if (group.status === 'EXCUSED') attendance.excused += count
  }
  attendance.attendanceRate = roundRate(
    attendance.present + attendance.late,
    attendance.total,
  )

  const teacherAttendance = {
    total: 0,
    present: 0,
    externalDuty: 0,
    onLeave: 0,
    absent: 0,
    other: 0,
  }
  for (const group of teacherAttendanceGroups) {
    const count = group._count._all
    teacherAttendance.total += count
    if (group.status === 'PRESENT') teacherAttendance.present += count
    else if (group.status === 'EXTERNAL_DUTY') teacherAttendance.externalDuty += count
    else if (group.status === 'ON_LEAVE') teacherAttendance.onLeave += count
    else if (group.status === 'ABSENT') teacherAttendance.absent += count
    else if (group.status === 'OTHER') teacherAttendance.other += count
  }

  const followUpByOutcome: Record<string, number> = {}
  for (const record of followUpsInRange) {
    const outcome = toApiFollowUpOutcome(record.outcome)
    followUpByOutcome[outcome] = (followUpByOutcome[outcome] ?? 0) + 1
  }

  const activityByStatus: Record<string, number> = {
    submitted: 0,
    confirmed: 0,
    cancelled: 0,
  }
  let externalActivitiesTotal = 0
  for (const group of activityGroups) {
    const count = group._count._all
    externalActivitiesTotal += count
    const status = group.status.toLowerCase()
    activityByStatus[status] = (activityByStatus[status] ?? 0) + count
  }

  const assignmentByStatus: Record<string, number> = {}
  let totalAssignments = 0
  for (const group of assignmentGroups) {
    const count = group._count._all
    totalAssignments += count
    assignmentByStatus[group.status.toLowerCase()] = count
  }

  const activityReportByStatus: Record<string, number> = {}
  let totalActivityReports = 0
  for (const group of activityReportGroups) {
    const count = group._count._all
    totalActivityReports += count
    activityReportByStatus[group.status.toLowerCase()] = count
  }

  const thresholds = {
    irregularAbsenceConsecutiveDays: school.irregularAbsenceConsecutiveDays,
    irregularAbsenceRollingDays: school.irregularAbsenceRollingDays,
    irregularAbsenceRollingWindowDays: school.irregularAbsenceRollingWindowDays,
  }
  let activeAlertCount = 0
  let consecutiveTriggerCount = 0
  let rollingTriggerCount = 0
  for (const student of studentsWithAttendance) {
    const alert = calculateAbsenceAlert(
      student.attendanceEntries,
      thresholds,
      today,
    )
    if (!alert.hasAlert) continue
    activeAlertCount += 1
    if (alert.triggeredBy.includes('consecutive')) consecutiveTriggerCount += 1
    if (alert.triggeredBy.includes('rolling')) rollingTriggerCount += 1
  }

  const retentionRate = roundRate(enrolledStudents, studentsTotal)
  const overview = {
    totalStudents: studentsTotal,
    enrolledStudents,
    droppedOutStudents,
    graduatedStudents,
    retentionRate,
    generalAttendanceRate: attendance.attendanceRate,
    studentAttendanceRate: attendance.attendanceRate,
    totalTeachers: activeTeachers,
    confirmedExternalActivities: activityByStatus.confirmed ?? 0,
    upcomingConfirmedActivities,
    totalActivityReports,
  }

  // Strictly aggregate-only: no student/teacher identifiers, names, or contact details.
  return {
    schoolId,
    schoolName: school.name,
    aggregateOnly: true,
    from: query.from ?? null,
    to: query.to ?? null,
    filters: {
      className: query.className ?? null,
      section: query.section ?? null,
    },
    overview,
    summary: {
      students: {
        totalStudents: studentsTotal,
        enrolledStudents,
        droppedOutStudents,
        graduatedStudents,
        retentionRate,
        dropoutsInRange,
        reEnrolmentsInRange,
        followUpsInRange: followUpsInRange.length,
      },
      attendance,
      welfareAlerts: {
        asOfDate: today,
        thresholds,
        totalActiveAlerts: activeAlertCount,
        byTrigger: {
          consecutive: consecutiveTriggerCount,
          rolling: rollingTriggerCount,
        },
      },
      followUps: {
        total: followUpsInRange.length,
        byOutcome: followUpByOutcome,
      },
      teachers: {
        totalTeachers: activeTeachers,
        attendance: teacherAttendance,
        leavePeriods,
        minimumStaffingHeadcount: school.minimumStaffingHeadcount,
      },
      externalActivities: {
        total: externalActivitiesTotal,
        byStatus: activityByStatus,
        upcomingConfirmed: upcomingConfirmedActivities,
        assignments: {
          total: totalAssignments,
          byStatus: assignmentByStatus,
        },
      },
      activityReports: {
        total: totalActivityReports,
        byStatus: activityReportByStatus,
      },
    },
  }
}

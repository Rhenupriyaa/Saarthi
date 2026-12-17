import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { formatDateOnly, getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import {
  assertSchoolQueryMatch,
  isAuthorisedSchoolLead,
} from '../teachers/teacher.access.js'
import {
  TO_PRISMA_TEACHER_ATTENDANCE,
  toApiLeaveType,
} from '../teachers/teacher.constants.js'
import {
  calculateStaffingForDate,
  loadStaffingContext,
} from '../teachers/staffing.utils.js'
import type { TeacherReportQuery } from './report.schemas.js'
import {
  buildDateFilter,
  buildPagination,
  countBy,
  paginateItems,
  teacherMatchesClassFilters,
  toCsv,
  type CsvColumn,
} from './report.utils.js'

export async function getTeacherReport(
  user: AuthenticatedUser,
  query: TeacherReportQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()
  const isLead = isAuthorisedSchoolLead(user)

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

  const dateFilter = buildDateFilter(query.from, query.to)
  const leaveWhere: Prisma.LeaveRecordWhereInput = {
    schoolId,
    ...(query.from ? { endDate: { gte: parseDateOnly(query.from) } } : {}),
    ...(query.to ? { startDate: { lte: parseDateOnly(query.to) } } : {}),
  }
  const activityWhere: Prisma.ExternalActivityWhereInput = {
    schoolId,
    ...(query.from ? { endDate: { gte: parseDateOnly(query.from) } } : {}),
    ...(query.to ? { startDate: { lte: parseDateOnly(query.to) } } : {}),
  }

  const [teachers, entries, leaves, activities] = await Promise.all([
    prisma.teacherProfile.findMany({
      where: { schoolId, user: { isActive: true } },
      select: {
        id: true,
        userId: true,
        teacherCode: true,
        subjects: true,
        assignedClasses: true,
        user: { select: { name: true } },
      },
    }),
    prisma.teacherAttendanceEntry.findMany({
      where: {
        schoolId,
        ...(dateFilter ? { date: dateFilter } : {}),
      },
      select: { id: true, teacherId: true, date: true, status: true },
      orderBy: [{ date: 'asc' }, { teacherId: 'asc' }],
    }),
    prisma.leaveRecord.findMany({
      where: leaveWhere,
      select: {
        id: true,
        teacherId: true,
        startDate: true,
        endDate: true,
        leaveType: true,
      },
      orderBy: [{ startDate: 'asc' }],
    }),
    prisma.externalActivity.findMany({
      where: activityWhere,
      select: {
        id: true,
        title: true,
        organisingInstitution: true,
        purpose: true,
        location: true,
        startDate: true,
        endDate: true,
        status: true,
        submittedById: true,
        submittedBy: { select: { id: true, name: true, category: true } },
        assignments: {
          where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
          select: {
            id: true,
            teacherId: true,
            status: true,
            hasStaffingWarningOverride: true,
            hasConflictOverride: true,
          },
        },
      },
      orderBy: [{ startDate: 'asc' }, { endDate: 'asc' }],
    }),
  ])

  teachers.sort((a, b) => a.user.name.localeCompare(b.user.name))

  const attendanceSummary = {
    total: entries.length,
    present: 0,
    externalDuty: 0,
    onLeave: 0,
    absent: 0,
    other: 0,
  }
  for (const entry of entries) {
    if (entry.status === 'PRESENT') attendanceSummary.present += 1
    else if (entry.status === 'EXTERNAL_DUTY') attendanceSummary.externalDuty += 1
    else if (entry.status === 'ON_LEAVE') attendanceSummary.onLeave += 1
    else if (entry.status === 'ABSENT') attendanceSummary.absent += 1
    else if (entry.status === 'OTHER') attendanceSummary.other += 1
  }

  const recordedDates = Array.from(
    new Set(entries.map((entry) => formatDateOnly(entry.date))),
  ).sort()

  let days: Array<{
    date: string
    totalTeachers: number
    presentOnSite: number
    onExternalDuty: number
    onLeave: number
    absent: number
    minimumStaffingHeadcount: number
    isStaffingWarningTriggered: boolean
    deficitCount: number
  }> = []
  if (recordedDates.length > 0) {
    const context = await loadStaffingContext(
      schoolId,
      recordedDates[0],
      recordedDates[recordedDates.length - 1],
    )
    days = recordedDates.map((date) => calculateStaffingForDate(context, date))
  }
  const staffingWarningDays = days.filter(
    (day) => day.isStaffingWarningTriggered,
  ).length

  const activityByStatus = {
    submitted: 0,
    confirmed: 0,
    cancelled: 0,
  }
  let activeAssignmentCount = 0
  let completedAssignmentCount = 0
  let staffingOverrideCount = 0
  let conflictOverrideCount = 0
  for (const activity of activities) {
    activityByStatus[activity.status.toLowerCase() as keyof typeof activityByStatus] += 1
    for (const assignment of activity.assignments) {
      activeAssignmentCount += 1
      if (assignment.status === 'COMPLETED') completedAssignmentCount += 1
      if (assignment.hasStaffingWarningOverride) staffingOverrideCount += 1
      if (assignment.hasConflictOverride) conflictOverrideCount += 1
    }
  }

  const visibleTeachers = teachers.filter((teacher) => {
    if (isLead) return true
    return teacher.id === user.teacherProfile?.id || teacher.userId === user.id
  })
  const classFilteredTeachers = visibleTeachers.filter((teacher) =>
    teacherMatchesClassFilters(
      teacher.assignedClasses,
      query.className,
      query.section,
    ),
  )
  const prismaStatusFilter = query.status
    ? TO_PRISMA_TEACHER_ATTENDANCE[query.status]
    : undefined

  const teacherRows = classFilteredTeachers
    .map((teacher) => {
      const teacherEntries = entries.filter(
        (entry) => entry.teacherId === teacher.id,
      )
      if (
        prismaStatusFilter &&
        !teacherEntries.some((entry) => entry.status === prismaStatusFilter)
      ) {
        return null
      }
      const presentDays = teacherEntries.filter(
        (entry) => entry.status === 'PRESENT',
      ).length
      const absentDays = teacherEntries.filter(
        (entry) => entry.status === 'ABSENT',
      ).length
      const externalDutyDays = teacherEntries.filter(
        (entry) => entry.status === 'EXTERNAL_DUTY',
      ).length
      const onLeaveDays = teacherEntries.filter(
        (entry) => entry.status === 'ON_LEAVE',
      ).length
      const otherDays = teacherEntries.filter(
        (entry) => entry.status === 'OTHER',
      ).length
      const leavePeriods = leaves.filter(
        (leave) => leave.teacherId === teacher.id,
      ).length
      const confirmedDuties = activities.filter(
        (activity) =>
          activity.status === 'CONFIRMED' &&
          activity.assignments.some(
            (assignment) => assignment.teacherId === teacher.id,
          ),
      ).length

      return {
        teacherId: teacher.id,
        teacherCode: teacher.teacherCode,
        name: teacher.user.name,
        subjects: teacher.subjects,
        assignedClasses: teacher.assignedClasses,
        presentDays,
        absentDays,
        externalDutyDays,
        onLeaveDays,
        otherDays,
        leavePeriods,
        confirmedDuties,
      }
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)

  const leaveByType = countBy(leaves, (leave) => toApiLeaveType(leave.leaveType))
  const externalActivities = activities.map((activity) => ({
    id: activity.id,
    title: activity.title,
    organisingInstitution: activity.organisingInstitution,
    purpose: activity.purpose,
    location: activity.location,
    startDate: formatDateOnly(activity.startDate),
    endDate: formatDateOnly(activity.endDate),
    status: activity.status.toLowerCase(),
    submittedBy: activity.submittedBy.name,
    submittedById: activity.submittedById,
    submittedByRole:
      activity.submittedBy.category === 'TEACHER' ? 'teacher' : 'volunteer',
    assignedTeacherIds: activity.assignments.map(
      (assignment) => assignment.teacherId,
    ),
    assignedTeacherCount: activity.assignments.length,
    assignmentCount: activity.assignments.length,
    hasStaffingWarningOverride: activity.assignments.some(
      (assignment) => assignment.hasStaffingWarningOverride,
    ),
    hasConflictOverride: activity.assignments.some(
      (assignment) => assignment.hasConflictOverride,
    ),
  }))

  const payload = {
    schoolId,
    schoolName: school.name,
    from: query.from ?? null,
    to: query.to ?? null,
    filters: {
      className: query.className ?? null,
      section: query.section ?? null,
      status: query.status ?? null,
    },
    today,
    minimumStaffingHeadcount: school.minimumStaffingHeadcount,
    thresholds: {
      minimumStaffingHeadcount: school.minimumStaffingHeadcount,
      irregularAbsenceConsecutiveDays: school.irregularAbsenceConsecutiveDays,
      irregularAbsenceRollingDays: school.irregularAbsenceRollingDays,
      irregularAbsenceRollingWindowDays: school.irregularAbsenceRollingWindowDays,
    },
    summary: {
      totalTeachers: teachers.length,
      attendance: attendanceSummary,
      presentDays: attendanceSummary.present,
      absentDays: attendanceSummary.absent,
      leavePeriods: leaves.length,
      leaveByType,
      externalDutyDays: attendanceSummary.externalDuty,
      staffingWarnings: staffingWarningDays,
      staffingWarningDays,
      minimumStaffingHeadcount: school.minimumStaffingHeadcount,
      externalActivities: {
        total: activities.length,
        byStatus: activityByStatus,
        confirmed: activityByStatus.confirmed,
        submitted: activityByStatus.submitted,
        cancelled: activityByStatus.cancelled,
        assignments: {
          active: activeAssignmentCount,
          completed: completedAssignmentCount,
          staffingOverrides: staffingOverrideCount,
          conflictOverrides: conflictOverrideCount,
        },
      },
      latestDay: days.length > 0 ? days[days.length - 1] : null,
    },
    days,
    dailyAvailability: days,
    externalActivities,
  }

  if (query.format === 'csv') {
    const csvColumns: CsvColumn<(typeof teacherRows)[number]>[] = [
      { header: 'teacherId', value: (row) => row.teacherId },
      { header: 'teacherCode', value: (row) => row.teacherCode },
      { header: 'teacherName', value: (row) => row.name },
      { header: 'subjects', value: (row) => row.subjects.join('; ') },
      { header: 'assignedClasses', value: (row) => row.assignedClasses.join('; ') },
      { header: 'presentDays', value: (row) => row.presentDays },
      { header: 'absentDays', value: (row) => row.absentDays },
      { header: 'externalDutyDays', value: (row) => row.externalDutyDays },
      { header: 'onLeaveDays', value: (row) => row.onLeaveDays },
      { header: 'otherDays', value: (row) => row.otherDays },
      { header: 'leavePeriods', value: (row) => row.leavePeriods },
      { header: 'confirmedDuties', value: (row) => row.confirmedDuties },
    ]
    return {
      ...payload,
      teachers: teacherRows,
      teacherSummaries: teacherRows,
      pagination: buildPagination(1, Math.max(teacherRows.length, 1), teacherRows.length),
      csv: {
        filename: `teacher-report-${today}.csv`,
        content: toCsv(csvColumns, teacherRows),
      },
    }
  }

  const paged = paginateItems(teacherRows, query.page, query.limit)
  return {
    ...payload,
    teachers: paged.items,
    teacherSummaries: paged.items,
    pagination: paged.pagination,
  }
}

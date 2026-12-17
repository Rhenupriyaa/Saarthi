import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { formatDateOnly, getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import {
  assertSchoolQueryMatch,
  isAuthorisedSchoolLead,
} from '../teachers/teacher.access.js'
import { TO_PRISMA_ACTIVITY_STATUS } from '../teachers/teacher.constants.js'
import {
  externalActivityInclude,
  serializeExternalActivity,
} from '../teachers/teacher.serializers.js'
import type { ExternalDutyReportQuery } from './report.schemas.js'
import {
  buildPagination,
  teacherMatchesClassFilters,
  toCsv,
  type CsvColumn,
} from './report.utils.js'

export async function getExternalDutyReport(
  user: AuthenticatedUser,
  query: ExternalDutyReportQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()
  const isLead = isAuthorisedSchoolLead(user)

  const where: Prisma.ExternalActivityWhereInput = {
    schoolId,
  }
  if (query.status) {
    where.status = TO_PRISMA_ACTIVITY_STATUS[query.status]
  }
  if (query.from) {
    where.endDate = { gte: parseDateOnly(query.from) }
  }
  if (query.to) {
    where.startDate = { lte: parseDateOnly(query.to) }
  }
  if (query.search) {
    const search = query.search
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { organisingInstitution: { contains: search, mode: 'insensitive' } },
      { purpose: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } },
    ]
  }

  const andConditions: Prisma.ExternalActivityWhereInput[] = []
  let teacherIdFilter: string | undefined
  if (query.teacherId) {
    const teacher = await prisma.teacherProfile.findFirst({
      where: {
        schoolId,
        OR: [{ id: query.teacherId }, { teacherCode: query.teacherId }],
      },
      select: { id: true },
    })
    if (!teacher) {
      andConditions.push({ id: { in: [] } })
    } else {
      teacherIdFilter = teacher.id
    }
  }

  if (query.className || query.section) {
    const profiles = await prisma.teacherProfile.findMany({
      where: { schoolId },
      select: { id: true, assignedClasses: true },
    })
    const matchingIds = profiles
      .filter((profile) =>
        teacherMatchesClassFilters(
          profile.assignedClasses,
          query.className,
          query.section,
        ),
      )
      .map((profile) => profile.id)
    if (teacherIdFilter && !matchingIds.includes(teacherIdFilter)) {
      andConditions.push({ id: { in: [] } })
    } else if (!teacherIdFilter) {
      teacherIdFilter = matchingIds.length > 0 ? '' : '__no_teacher__'
      if (matchingIds.length === 0) {
        andConditions.push({ id: { in: [] } })
      } else {
        andConditions.push({
          assignments: { some: { teacherId: { in: matchingIds } } },
        })
        teacherIdFilter = undefined
      }
    }
  }

  if (teacherIdFilter) {
    andConditions.push({
      assignments: { some: { teacherId: teacherIdFilter } },
    })
  }
  if (andConditions.length > 0) {
    where.AND = andConditions
  }

  const [total, summaryActivities, pagedActivities] = await Promise.all([
    prisma.externalActivity.count({ where }),
    prisma.externalActivity.findMany({
      where,
      select: {
        id: true,
        status: true,
        assignments: {
          select: {
            teacherId: true,
            status: true,
            hasStaffingWarningOverride: true,
            hasConflictOverride: true,
          },
        },
      },
    }),
    query.format === 'csv'
      ? prisma.externalActivity.findMany({
          where,
          include: externalActivityInclude,
          orderBy: [{ startDate: 'asc' }, { submittedAt: 'desc' }],
          take: 5000,
        })
      : prisma.externalActivity.findMany({
          where,
          include: externalActivityInclude,
          orderBy: [{ startDate: 'asc' }, { submittedAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
  ])

  const byStatus = { submitted: 0, confirmed: 0, cancelled: 0 }
  const assignmentByStatus = { confirmed: 0, completed: 0, cancelled: 0 }
  const uniqueTeacherIds = new Set<string>()
  let totalAssignments = 0
  let staffingOverrides = 0
  let conflictOverrides = 0
  let activitiesWithOverrides = 0
  for (const activity of summaryActivities) {
    const key = activity.status.toLowerCase() as keyof typeof byStatus
    byStatus[key] += 1
    let hasOverride = false
    for (const assignment of activity.assignments) {
      totalAssignments += 1
      uniqueTeacherIds.add(assignment.teacherId)
      const statusKey = assignment.status.toLowerCase() as keyof typeof assignmentByStatus
      assignmentByStatus[statusKey] += 1
      if (assignment.hasStaffingWarningOverride) {
        staffingOverrides += 1
        hasOverride = true
      }
      if (assignment.hasConflictOverride) {
        conflictOverrides += 1
        hasOverride = true
      }
    }
    if (hasOverride) activitiesWithOverrides += 1
  }

  const serialized = pagedActivities.map((activity) =>
    serializeExternalActivity(activity, { includeAudits: isLead }),
  )

  const payload = {
    schoolId,
    schoolName: user.school.name,
    from: query.from ?? null,
    to: query.to ?? null,
    filters: {
      status: query.status ?? null,
      teacherId: query.teacherId ?? null,
      search: query.search ?? null,
      className: query.className ?? null,
      section: query.section ?? null,
    },
    summary: {
      total,
      byStatus,
      submitted: byStatus.submitted,
      confirmed: byStatus.confirmed,
      cancelled: byStatus.cancelled,
      assignments: {
        total: totalAssignments,
        active: assignmentByStatus.confirmed + assignmentByStatus.completed,
        confirmed: assignmentByStatus.confirmed,
        completed: assignmentByStatus.completed,
        cancelled: assignmentByStatus.cancelled,
        uniqueTeachers: uniqueTeacherIds.size,
        staffingOverrides,
        conflictOverrides,
        activitiesWithOverrides,
      },
    },
  }

  if (query.format === 'csv') {
    const csvColumns: CsvColumn<(typeof serialized)[number]>[] = [
      { header: 'activityId', value: (row) => row.id },
      { header: 'title', value: (row) => row.title },
      { header: 'status', value: (row) => row.status },
      { header: 'startDate', value: (row) => row.startDate },
      { header: 'endDate', value: (row) => row.endDate },
      { header: 'organisingInstitution', value: (row) => row.organisingInstitution },
      { header: 'location', value: (row) => row.location },
      { header: 'submittedBy', value: (row) => row.submittedBy },
      { header: 'assignmentCount', value: (row) => row.assignments.length },
      {
        header: 'assignments',
        value: (row) =>
          row.assignments
            .map(
              (assignment) =>
                `${assignment.teacherName} (${assignment.teacherCode}):${assignment.status}`,
            )
            .join('; '),
      },
      {
        header: 'staffingOverride',
        value: (row) =>
          row.assignments.some((assignment) => assignment.hasStaffingWarningOverride),
      },
      {
        header: 'conflictOverride',
        value: (row) =>
          row.assignments.some((assignment) => assignment.hasConflictOverride),
      },
    ]
    return {
      ...payload,
      activities: serialized,
      externalDuties: serialized,
      pagination: buildPagination(1, Math.max(serialized.length, 1), total),
      csv: {
        filename: `external-duty-report-${today}.csv`,
        content: toCsv(csvColumns, serialized),
      },
    }
  }

  return {
    ...payload,
    activities: serialized,
    externalDuties: serialized,
    pagination: buildPagination(query.page, query.limit, total),
  }
}

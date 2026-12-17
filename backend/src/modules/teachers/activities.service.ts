import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import {
  assertSchoolQueryMatch,
  assertTeacherRole,
  isAuthorisedSchoolLead,
} from './teacher.access.js'
import {
  TO_PRISMA_ACTIVITY_REPORT_STATUS,
  toApiActivityReportStatus,
} from './teacher.constants.js'
import type {
  ActivityReportCalendarQuery,
  CreateActivityReportInput,
  ListActivityReportsQuery,
  ReviewActivityReportInput,
  UpdateActivityReportInput,
} from './teacher.schemas.js'
import {
  activityReportInclude,
  serializeActivityReport,
} from './teacher.serializers.js'

function assertNotFuture(dateOnly: string) {
  if (dateOnly > getLocalTodayDateOnly()) {
    throw new AppError('Activity report date cannot be in the future', 400, 'INVALID_DATE')
  }
}

async function requireReportInSchool(
  user: AuthenticatedUser,
  reportId: string,
  db: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const report = await db.activityReport.findFirst({
    where: { id: reportId, schoolId: user.school.id },
    include: activityReportInclude,
  })
  if (!report) {
    throw new AppError('Activity report not found', 404, 'NOT_FOUND')
  }
  return report
}

export async function createActivityReport(
  user: AuthenticatedUser,
  input: CreateActivityReportInput,
) {
  assertSchoolQueryMatch(user, input.schoolId)
  assertNotFuture(input.date)

  const report = await prisma.$transaction(async (tx) => {
    const created = await tx.activityReport.create({
      data: {
        schoolId: user.school.id,
        submittedById: user.id,
        title: input.title,
        description: input.description,
        date: parseDateOnly(input.date),
        category: input.category,
        details: input.details ?? null,
        status: 'SUBMITTED',
      },
    })

    await tx.activityReportAuditEntry.create({
      data: {
        reportId: created.id,
        action: 'SUBMITTED',
        previousStatus: null,
        updatedStatus: 'SUBMITTED',
        changedById: user.id,
        notes: 'Activity report submitted',
      },
    })

    return tx.activityReport.findUniqueOrThrow({
      where: { id: created.id },
      include: activityReportInclude,
    })
  })

  return serializeActivityReport(report, { includeAudits: true })
}

export async function listActivityReports(
  user: AuthenticatedUser,
  query: ListActivityReportsQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)

  const where: Prisma.ActivityReportWhereInput = {
    schoolId: user.school.id,
  }

  if (user.role === 'volunteer' || query.mine) {
    where.submittedById = user.id
  }
  if (query.status) {
    where.status = TO_PRISMA_ACTIVITY_REPORT_STATUS[query.status]
  }
  if (query.category) {
    where.category = { equals: query.category, mode: 'insensitive' }
  }
  if (query.from || query.to) {
    where.date = {
      ...(query.from ? { gte: parseDateOnly(query.from) } : {}),
      ...(query.to ? { lte: parseDateOnly(query.to) } : {}),
    }
  }
  if (query.search) {
    const search = query.search
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { category: { contains: search, mode: 'insensitive' } },
      { details: { contains: search, mode: 'insensitive' } },
    ]
  }

  const [total, reports] = await Promise.all([
    prisma.activityReport.count({ where }),
    prisma.activityReport.findMany({
      where,
      include: activityReportInclude,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ])

  return {
    reports: reports.map((report) =>
      serializeActivityReport(report, { includeAudits: false }),
    ),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  }
}

export async function getActivityReport(
  user: AuthenticatedUser,
  reportId: string,
) {
  const report = await requireReportInSchool(user, reportId)
  if (user.role === 'volunteer' && report.submittedById !== user.id) {
    throw new AppError(
      'Volunteers may only view their own activity submissions',
      403,
      'FORBIDDEN',
    )
  }
  return serializeActivityReport(report, { includeAudits: true })
}

export async function updateActivityReport(
  user: AuthenticatedUser,
  reportId: string,
  input: UpdateActivityReportInput,
) {
  const existing = await requireReportInSchool(user, reportId)
  const isTeacher = user.role === 'teacher'
  const isSubmitter = existing.submittedById === user.id

  if (!isTeacher) {
    if (!isSubmitter) {
      throw new AppError(
        'Volunteers may only update their own activity submissions',
        403,
        'FORBIDDEN',
      )
    }
    if (input.status !== undefined || input.reviewNotes !== undefined) {
      throw new AppError(
        'Only teachers may review or change the status of activity reports',
        403,
        'FORBIDDEN',
      )
    }
    if (existing.status !== 'SUBMITTED') {
      throw new AppError(
        'Activity reports that have been reviewed can no longer be edited by the submitter',
        409,
        'REPORT_LOCKED',
      )
    }
  }

  if (input.date !== undefined) {
    assertNotFuture(input.date)
  }

  const nextStatus =
    input.status !== undefined
      ? TO_PRISMA_ACTIVITY_REPORT_STATUS[input.status]
      : existing.status

  const data: Prisma.ActivityReportUpdateInput = {}
  if (input.title !== undefined) data.title = input.title
  if (input.description !== undefined) data.description = input.description
  if (input.date !== undefined) data.date = parseDateOnly(input.date)
  if (input.category !== undefined) data.category = input.category
  if (input.details !== undefined) data.details = input.details

  if (isTeacher) {
    if (input.status !== undefined) {
      data.status = nextStatus
      if (nextStatus === 'SUBMITTED') {
        data.reviewedBy = { disconnect: true }
        data.reviewedAt = null
        data.reviewNotes = input.reviewNotes ?? null
      } else {
        data.reviewedBy = { connect: { id: user.id } }
        data.reviewedAt = new Date()
        data.reviewNotes =
          input.reviewNotes !== undefined
            ? input.reviewNotes
            : existing.reviewNotes ?? null
      }
    } else if (input.reviewNotes !== undefined) {
      data.reviewNotes = input.reviewNotes
    }
  }

  const changedFields = Object.keys(input)
  const isReviewAction =
    isTeacher && (input.status !== undefined || input.reviewNotes !== undefined)

  const report = await prisma.$transaction(async (tx) => {
    await tx.activityReport.update({
      where: { id: existing.id },
      data,
    })

    await tx.activityReportAuditEntry.create({
      data: {
        reportId: existing.id,
        action: isReviewAction && nextStatus !== existing.status ? 'REVIEWED' : 'UPDATED',
        previousStatus: existing.status,
        updatedStatus: nextStatus,
        changedById: user.id,
        notes:
          input.reviewNotes ??
          `Updated fields: ${changedFields.join(', ')}`,
      },
    })

    return tx.activityReport.findUniqueOrThrow({
      where: { id: existing.id },
      include: activityReportInclude,
    })
  })

  return serializeActivityReport(report, { includeAudits: true })
}

export async function reviewActivityReport(
  user: AuthenticatedUser,
  reportId: string,
  input: ReviewActivityReportInput,
) {
  assertTeacherRole(user)
  const existing = await requireReportInSchool(user, reportId)

  if (input.status === 'submitted') {
    throw new AppError(
      'Review status must be reviewed, approved, or rejected',
      400,
      'INVALID_REVIEW_STATUS',
    )
  }

  const nextStatus = TO_PRISMA_ACTIVITY_REPORT_STATUS[input.status]

  const report = await prisma.$transaction(async (tx) => {
    await tx.activityReport.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        reviewedById: user.id,
        reviewedAt: new Date(),
        reviewNotes: input.reviewNotes ?? existing.reviewNotes ?? null,
      },
    })

    await tx.activityReportAuditEntry.create({
      data: {
        reportId: existing.id,
        action: 'REVIEWED',
        previousStatus: existing.status,
        updatedStatus: nextStatus,
        changedById: user.id,
        notes:
          input.reviewNotes ??
          `Activity report marked ${toApiActivityReportStatus(nextStatus)}`,
      },
    })

    return tx.activityReport.findUniqueOrThrow({
      where: { id: existing.id },
      include: activityReportInclude,
    })
  })

  return serializeActivityReport(report, { includeAudits: true })
}

export async function getActivityReportsCalendar(
  user: AuthenticatedUser,
  query: ActivityReportCalendarQuery,
) {
  const where: Prisma.ActivityReportWhereInput = {
    schoolId: user.school.id,
  }
  if (user.role === 'volunteer') {
    where.submittedById = user.id
  }
  if (query.status) {
    where.status = TO_PRISMA_ACTIVITY_REPORT_STATUS[query.status]
  }
  if (query.from || query.to) {
    where.date = {
      ...(query.from ? { gte: parseDateOnly(query.from) } : {}),
      ...(query.to ? { lte: parseDateOnly(query.to) } : {}),
    }
  }

  const reports = await prisma.activityReport.findMany({
    where,
    include: activityReportInclude,
    orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
  })

  const serialized = reports.map((report) =>
    serializeActivityReport(report, { includeAudits: false }),
  )

  const dayMap = new Map<string, ReturnType<typeof serializeActivityReport>[]>()
  for (const report of serialized) {
    const existing = dayMap.get(report.date) ?? []
    existing.push(report)
    dayMap.set(report.date, existing)
  }

  return {
    from: query.from ?? null,
    to: query.to ?? null,
    reports: serialized,
    days: Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({ date, reports: items })),
  }
}

// Re-exported for permission checks by routes/tests without duplicating logic.
export { isAuthorisedSchoolLead }

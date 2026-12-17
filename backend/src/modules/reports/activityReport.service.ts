import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import {
  assertSchoolQueryMatch,
  isAuthorisedSchoolLead,
} from '../teachers/teacher.access.js'
import { TO_PRISMA_ACTIVITY_REPORT_STATUS } from '../teachers/teacher.constants.js'
import {
  activityReportInclude,
  serializeActivityReport,
} from '../teachers/teacher.serializers.js'
import type { ActivityReportQuery } from './report.schemas.js'
import {
  buildPagination,
  toCsv,
  type CsvColumn,
} from './report.utils.js'

export async function getActivitySubmissionReport(
  user: AuthenticatedUser,
  query: ActivityReportQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()
  const isLead = isAuthorisedSchoolLead(user)

  const where: Prisma.ActivityReportWhereInput = { schoolId }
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

  const [summaryRecords, pagedRecords] = await Promise.all([
    prisma.activityReport.findMany({
      where,
      select: {
        id: true,
        status: true,
        category: true,
        submittedById: true,
        reviewedById: true,
      },
    }),
    query.format === 'csv'
      ? prisma.activityReport.findMany({
          where,
          include: activityReportInclude,
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 5000,
        })
      : prisma.activityReport.findMany({
          where,
          include: activityReportInclude,
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
  ])

  const byStatus = { submitted: 0, reviewed: 0, approved: 0, rejected: 0 }
  const byCategory: Record<string, number> = {}
  const submitterCounts = new Map<string, number>()
  for (const record of summaryRecords) {
    const key = record.status.toLowerCase() as keyof typeof byStatus
    byStatus[key] += 1
    byCategory[record.category] = (byCategory[record.category] ?? 0) + 1
    submitterCounts.set(
      record.submittedById,
      (submitterCounts.get(record.submittedById) ?? 0) + 1,
    )
  }

  const serialized = pagedRecords.map((record) =>
    serializeActivityReport(record, { includeAudits: isLead && query.mine !== true }),
  )

  const payload = {
    schoolId,
    schoolName: user.school.name,
    from: query.from ?? null,
    to: query.to ?? null,
    filters: {
      status: query.status ?? null,
      category: query.category ?? null,
      search: query.search ?? null,
      mine: query.mine ?? null,
    },
    asOfDate: today,
    summary: {
      total: summaryRecords.length,
      byStatus,
      submitted: byStatus.submitted,
      approved: byStatus.approved,
      rejected: byStatus.rejected,
      pendingReview: byStatus.submitted,
      reviewed:
        byStatus.reviewed +
        byStatus.approved +
        byStatus.rejected,
      byCategory,
      uniqueSubmitters: submitterCounts.size,
      reviewedReports: summaryRecords.filter(
        (record) => record.reviewedById !== null,
      ).length,
    },
  }

  if (query.format === 'csv') {
    const csvColumns: CsvColumn<(typeof serialized)[number]>[] = [
      { header: 'reportId', value: (row) => row.id },
      { header: 'title', value: (row) => row.title },
      { header: 'date', value: (row) => row.date },
      { header: 'category', value: (row) => row.category },
      { header: 'status', value: (row) => row.status },
      { header: 'submittedBy', value: (row) => row.submittedBy },
      { header: 'submittedByRole', value: (row) => row.submittedByRole },
      { header: 'reviewedBy', value: (row) => row.reviewedBy ?? '' },
      { header: 'reviewedAt', value: (row) => row.reviewedAt ?? '' },
      { header: 'reviewNotes', value: (row) => row.reviewNotes ?? '' },
      { header: 'description', value: (row) => row.description },
    ]
    return {
      ...payload,
      reports: serialized,
      pagination: buildPagination(
        1,
        Math.max(serialized.length, 1),
        summaryRecords.length,
      ),
      csv: {
        filename: `activity-report-${today}.csv`,
        content: toCsv(csvColumns, serialized),
      },
    }
  }

  return {
    ...payload,
    reports: serialized,
    pagination: buildPagination(
      query.page,
      query.limit,
      summaryRecords.length,
    ),
  }
}

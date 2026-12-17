import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly } from '../../utils/dates.js'
import { assertSchoolQueryMatch } from '../teachers/teacher.access.js'
import { calculateAbsenceAlert } from '../students/alert.utils.js'
import {
  API_FOLLOW_UP_OUTCOMES,
  API_FOLLOW_UP_PROMPTS,
  TO_PRISMA_FOLLOW_UP_OUTCOME,
  TO_PRISMA_FOLLOW_UP_PROMPT,
  toApiFollowUpOutcome,
  toApiFollowUpPrompt,
} from '../students/student.constants.js'
import {
  followUpInclude,
  serializeFollowUp,
  serializeStudentSummary,
  studentSummarySelect,
} from '../students/student.serializers.js'
import { getSchoolAlertThresholds } from '../students/student.settings.js'
import type { FollowUpReportQuery, ReportSummaryQuery } from './report.schemas.js'
import {
  buildDateFilter,
  buildPagination,
  buildReportStudentWhere,
  countBy,
  toCsv,
  type CsvColumn,
} from './report.utils.js'

export async function getFollowUpReport(
  user: AuthenticatedUser,
  query: FollowUpReportQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()

  const baseStudentScope = buildReportStudentWhere(user, {
    className: query.className,
    section: query.section,
  })
  const studentScope: Prisma.StudentWhereInput = query.studentId
    ? {
        AND: [
          baseStudentScope,
          { OR: [{ id: query.studentId }, { studentCode: query.studentId }] },
        ],
      }
    : baseStudentScope

  const where: Prisma.FollowUpRecordWhereInput = {
    schoolId,
    student: { is: studentScope },
  }
  const outcomeValue = query.outcome ?? query.status
  if (query.open === true) {
    where.outcome = 'PENDING'
  } else if (outcomeValue) {
    where.outcome = TO_PRISMA_FOLLOW_UP_OUTCOME[outcomeValue]
  } else if (query.open === false) {
    where.outcome = { not: 'PENDING' }
  }
  if (query.promptedBy) {
    where.promptedBy = TO_PRISMA_FOLLOW_UP_PROMPT[query.promptedBy]
  }
  const dateFilter = buildDateFilter(query.from, query.to)
  if (dateFilter) where.date = dateFilter

  const includeStudent = {
    ...followUpInclude,
    student: { select: studentSummarySelect },
  } satisfies Prisma.FollowUpRecordInclude

  const [allSummaryRecords, records] = await Promise.all([
    prisma.followUpRecord.findMany({
      where,
      select: {
        id: true,
        outcome: true,
        promptedBy: true,
        date: true,
        dropoutRecordId: true,
      },
    }),
    query.format === 'csv'
      ? prisma.followUpRecord.findMany({
          where,
          include: includeStudent,
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 5000,
        })
      : prisma.followUpRecord.findMany({
          where,
          include: includeStudent,
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
  ])

  const outcomeCounts = countBy(allSummaryRecords, (record) =>
    toApiFollowUpOutcome(record.outcome),
  )
  const byOutcome: Record<string, number> = {}
  for (const outcome of API_FOLLOW_UP_OUTCOMES) {
    byOutcome[outcome] = outcomeCounts[outcome] ?? 0
  }
  const promptCounts = countBy(allSummaryRecords, (record) =>
    record.promptedBy ? toApiFollowUpPrompt(record.promptedBy) : 'none',
  )
  const byPromptedBy: Record<string, number> = { none: promptCounts.none ?? 0 }
  for (const prompt of API_FOLLOW_UP_PROMPTS) {
    byPromptedBy[prompt] = promptCounts[prompt] ?? 0
  }

  const serialized = records.map((record) =>
    serializeFollowUp(record, record.student),
  )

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
      outcome: outcomeValue ?? null,
      open: query.open ?? null,
      promptedBy: query.promptedBy ?? null,
      studentId: query.studentId ?? null,
    },
    summary: {
      total: allSummaryRecords.length,
      pending: byOutcome.pending,
      resolved: byOutcome.resolved,
      open: byOutcome.pending,
      closed: allSummaryRecords.length - byOutcome.pending,
      byOutcome,
      byPromptedBy,
      withDropoutRecord: allSummaryRecords.filter(
        (record) => record.dropoutRecordId !== null,
      ).length,
    },
  }

  if (query.format === 'csv') {
    const csvColumns: CsvColumn<(typeof serialized)[number]>[] = [
      { header: 'followUpId', value: (row) => row.id },
      { header: 'studentId', value: (row) => row.studentId },
      { header: 'studentCode', value: (row) => row.student?.studentCode ?? '' },
      { header: 'studentName', value: (row) => row.student?.name ?? '' },
      { header: 'className', value: (row) => row.student?.className ?? '' },
      { header: 'section', value: (row) => row.student?.section ?? '' },
      { header: 'date', value: (row) => row.date },
      { header: 'promptedBy', value: (row) => row.promptedBy ?? '' },
      { header: 'responsibleStaff', value: (row) => row.responsibleStaff },
      { header: 'actionTaken', value: (row) => row.actionTaken },
      { header: 'outcome', value: (row) => row.outcome },
      { header: 'notes', value: (row) => row.notes ?? '' },
      { header: 'createdBy', value: (row) => row.createdByName },
    ]
    return {
      ...payload,
      followUps: serialized,
      pagination: buildPagination(
        1,
        Math.max(serialized.length, 1),
        allSummaryRecords.length,
      ),
      csv: {
        filename: `follow-up-report-${today}.csv`,
        content: toCsv(csvColumns, serialized),
      },
    }
  }

  return {
    ...payload,
    followUps: serialized,
    pagination: buildPagination(
      query.page,
      query.limit,
      allSummaryRecords.length,
    ),
  }
}

export async function getWelfareAlertReport(
  user: AuthenticatedUser,
  query: ReportSummaryQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()
  const thresholds = await getSchoolAlertThresholds(schoolId)

  const studentWhere = buildReportStudentWhere(user, {
    className: query.className,
    section: query.section,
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

  const alerts = students
    .map((student) => ({
      student,
      alert: calculateAbsenceAlert(student.attendanceEntries, thresholds, today),
    }))
    .filter((item) => item.alert.hasAlert)
    .map((item) => ({
      student: serializeStudentSummary(item.student),
      alert: {
        ...item.alert,
        asOfDate: today,
      },
    }))

  const consecutive = alerts.filter((item) =>
    item.alert.triggeredBy.includes('consecutive'),
  ).length
  const rolling = alerts.filter((item) =>
    item.alert.triggeredBy.includes('rolling'),
  ).length

  return {
    schoolId,
    schoolName: user.school.name,
    asOfDate: today,
    aggregateOnly: false,
    thresholds,
    filters: {
      className: query.className ?? null,
      section: query.section ?? null,
    },
    summary: {
      totalStudents: students.length,
      totalActiveAlerts: alerts.length,
      byTrigger: { consecutive, rolling },
      byEnrolmentStatus: countBy(alerts, (item) => item.student.enrolmentStatus),
    },
    total: alerts.length,
    alerts,
  }
}

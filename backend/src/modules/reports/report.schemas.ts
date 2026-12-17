import { z } from 'zod'
import { normalizeEnumAlias } from '../../utils/enums.js'
import {
  API_ATTENDANCE_STATUSES,
  API_ENROLMENT_STATUSES,
  ATTENDANCE_ALIASES,
  ENROLMENT_ALIASES,
} from '../students/student.constants.js'
import {
  attendanceStatusSchema,
  dateOnlySchema,
  dropoutReasonSchema,
  enrolmentStatusSchema,
  followUpOutcomeSchema,
  followUpPromptSchema,
  verificationStatusSchema,
} from '../students/student.schemas.js'
import {
  activityReportStatusSchema,
  activityStatusSchema,
  teacherAttendanceStatusSchema,
} from '../teachers/teacher.schemas.js'

const STUDENT_REPORT_STATUS_ALIASES: Record<string, string> = {
  ...ENROLMENT_ALIASES,
  ...ATTENDANCE_ALIASES,
}

const studentReportStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, STUDENT_REPORT_STATUS_ALIASES),
  z.enum([...API_ENROLMENT_STATUSES, ...API_ATTENDANCE_STATUSES]),
)

export const booleanQuerySchema = z.preprocess((value) => {
  if (value === 'true' || value === true || value === '1' || value === 1) return true
  if (value === 'false' || value === false || value === '0' || value === 0) return false
  return value
}, z.boolean())

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}

const formatField = z.enum(['json', 'csv']).optional().default('json')

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function pickAlias(query: Record<string, unknown>, target: string, aliases: string[]) {
  if (query[target] === undefined) {
    for (const alias of aliases) {
      if (query[alias] !== undefined) {
        query[target] = query[alias]
        break
      }
    }
  }
  for (const alias of aliases) delete query[alias]
}

function normalizeReportQuery(raw: unknown): unknown {
  if (!isPlainObject(raw)) return raw
  const query = { ...raw }

  pickAlias(query, 'from', ['startDate', 'dateFrom', 'fromDate'])
  pickAlias(query, 'to', ['endDate', 'dateTo', 'toDate'])
  pickAlias(query, 'className', ['class'])
  pickAlias(query, 'limit', ['pageSize'])

  if (query.format === undefined) {
    const csvFlag = query.csv
    if (
      query.export === 'csv' ||
      query.export === 'CSV' ||
      csvFlag === 'true' ||
      csvFlag === '1' ||
      csvFlag === true
    ) {
      query.format = 'csv'
    } else if (query.export !== undefined && typeof query.export === 'string') {
      query.format = query.export
    }
  }
  delete query.export
  delete query.csv

  if (typeof query.format === 'string') {
    query.format = query.format.trim().toLowerCase()
  }
  if (typeof query.status === 'string') {
    query.status = query.status.trim()
  }
  return query
}

const dateRangeRefinement = (
  value: { from?: string; to?: string },
  ctx: z.RefinementCtx,
) => {
  if (value.from && value.to && value.from > value.to) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['to'],
      message: 'to must be on or after from',
    })
  }
}

const schoolIdField = z.string().trim().min(1).max(100).optional()
const classNameField = z.string().trim().min(1).max(50).optional()
const sectionField = z.string().trim().min(1).max(20).optional()

export const reportSummaryQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      className: classNameField,
      section: sectionField,
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine(dateRangeRefinement),
)

export const studentReportQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      ...paginationFields,
      format: formatField,
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      className: classNameField,
      section: sectionField,
      status: studentReportStatusSchema.optional(),
      enrolmentStatus: enrolmentStatusSchema.optional(),
      attendanceStatus: attendanceStatusSchema.optional(),
      dropoutReason: dropoutReasonSchema.optional(),
      verificationStatus: verificationStatusSchema.optional(),
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine(dateRangeRefinement),
)

export const teacherReportQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      ...paginationFields,
      format: formatField,
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      className: classNameField,
      section: sectionField,
      status: teacherAttendanceStatusSchema.optional(),
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine(dateRangeRefinement),
)

export const externalDutyReportQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      ...paginationFields,
      format: formatField,
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      status: activityStatusSchema.optional(),
      teacherId: z.string().trim().min(1).max(100).optional(),
      search: z.string().trim().min(1).max(100).optional(),
      className: classNameField,
      section: sectionField,
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine(dateRangeRefinement),
)

export const activityReportQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      ...paginationFields,
      format: formatField,
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      status: activityReportStatusSchema.optional(),
      category: z.string().trim().min(1).max(100).optional(),
      search: z.string().trim().min(1).max(100).optional(),
      mine: booleanQuerySchema.optional(),
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine(dateRangeRefinement),
)

export const followUpReportQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      ...paginationFields,
      format: formatField,
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      className: classNameField,
      section: sectionField,
      status: followUpOutcomeSchema.optional(),
      outcome: followUpOutcomeSchema.optional(),
      open: booleanQuerySchema.optional(),
      promptedBy: followUpPromptSchema.optional(),
      studentId: z.string().trim().min(1).max(100).optional(),
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine((value, ctx) => {
      dateRangeRefinement(value, ctx)
      if (value.open === true && (value.outcome ?? value.status) && (value.outcome ?? value.status) !== 'pending') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['outcome'],
          message: 'open=true only applies to pending follow-ups',
        })
      }
    }),
)

export const attendanceReportQuerySchema = z.preprocess(
  normalizeReportQuery,
  z
    .object({
      ...paginationFields,
      format: formatField,
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      className: classNameField,
      section: sectionField,
      status: attendanceStatusSchema.optional(),
      schoolId: schoolIdField,
    })
    .strict()
    .superRefine(dateRangeRefinement),
)

export type ReportSummaryQuery = z.infer<typeof reportSummaryQuerySchema>
export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>
export type StudentReportQuery = z.infer<typeof studentReportQuerySchema>
export type TeacherReportQuery = z.infer<typeof teacherReportQuerySchema>
export type ExternalDutyReportQuery = z.infer<typeof externalDutyReportQuerySchema>
export type ActivityReportQuery = z.infer<typeof activityReportQuerySchema>
export type FollowUpReportQuery = z.infer<typeof followUpReportQuerySchema>

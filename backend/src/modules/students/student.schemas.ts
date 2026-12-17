import { z } from 'zod'
import { getLocalTodayDateOnly, isValidDateOnly } from '../../utils/dates.js'
import {
  API_ATTENDANCE_STATUSES,
  API_DROPOUT_REASONS,
  API_ENROLMENT_STATUSES,
  API_FOLLOW_UP_OUTCOMES,
  API_FOLLOW_UP_PROMPTS,
  API_GENDERS,
  API_VERIFICATION_STATUSES,
  ATTENDANCE_ALIASES,
  DROPOUT_REASON_ALIASES,
  ENROLMENT_ALIASES,
  FOLLOW_UP_OUTCOME_ALIASES,
  FOLLOW_UP_PROMPT_ALIASES,
  GENDER_ALIASES,
  VERIFICATION_ALIASES,
  normalizeEnumAlias,
} from './student.constants.js'

export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine(isValidDateOnly, 'Invalid calendar date')

export const notFutureDateSchema = dateOnlySchema.refine(
  (value) => value <= getLocalTodayDateOnly(),
  'Date cannot be in the future',
)

export const enrolmentStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, ENROLMENT_ALIASES),
  z.enum(API_ENROLMENT_STATUSES),
)

export const attendanceStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, ATTENDANCE_ALIASES),
  z.enum(API_ATTENDANCE_STATUSES),
)

export const genderSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, GENDER_ALIASES),
  z.enum(API_GENDERS),
)

export const dropoutReasonSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, DROPOUT_REASON_ALIASES),
  z.enum(API_DROPOUT_REASONS),
)

export const verificationStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, VERIFICATION_ALIASES),
  z.enum(API_VERIFICATION_STATUSES),
)

export const followUpPromptSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, FOLLOW_UP_PROMPT_ALIASES),
  z.enum(API_FOLLOW_UP_PROMPTS),
)

export const followUpOutcomeSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, FOLLOW_UP_OUTCOME_ALIASES),
  z.enum(API_FOLLOW_UP_OUTCOMES),
)

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeStudentBody(raw: unknown): unknown {
  if (!isPlainObject(raw)) return raw
  const body = { ...raw }
  if (body.studentCode === undefined && body.studentId !== undefined) {
    body.studentCode = body.studentId
  }
  delete body.studentId
  if (body.className === undefined && body.class !== undefined) {
    body.className = body.class
  }
  delete body.class
  return body
}

function normalizeListQuery(raw: unknown): unknown {
  if (!isPlainObject(raw)) return raw
  const query = { ...raw }
  if (query.className === undefined && query.class !== undefined) {
    query.className = query.class
  }
  delete query.class
  if (query.search === undefined && query.q !== undefined) {
    query.search = query.q
  }
  delete query.q
  return query
}

function normalizeClassQuery(raw: unknown): unknown {
  if (!isPlainObject(raw)) return raw
  const query = { ...raw }
  if (query.className === undefined && query.class !== undefined) {
    query.className = query.class
  }
  delete query.class
  return query
}

const studentFields = {
  studentCode: z.string().trim().min(1, 'Student code is required').max(50),
  name: z.string().trim().min(2, 'Student name is required').max(150),
  className: z.string().trim().min(1, 'Class is required').max(50),
  section: z.string().trim().min(1, 'Section is required').max(20),
  gender: genderSchema,
  dob: notFutureDateSchema,
  guardianName: z.string().trim().min(2, 'Guardian name is required').max(150),
  contactNumber: z.string().trim().min(3, 'Contact number is required').max(30),
}

export const createStudentSchema = z.preprocess(
  normalizeStudentBody,
  z.object(studentFields).strict(),
)

export const updateStudentSchema = z.preprocess(
  normalizeStudentBody,
  z
    .object({
      studentCode: studentFields.studentCode.optional(),
      name: studentFields.name.optional(),
      className: studentFields.className.optional(),
      section: studentFields.section.optional(),
      gender: studentFields.gender.optional(),
      dob: studentFields.dob.optional(),
      guardianName: studentFields.guardianName.optional(),
      contactNumber: studentFields.contactNumber.optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
      message: 'At least one student field is required',
    }),
)

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}

export const listStudentsQuerySchema = z.preprocess(
  normalizeListQuery,
  z
    .object({
      ...paginationFields,
      search: z.string().trim().min(1).max(100).optional(),
      className: z.string().trim().min(1).max(50).optional(),
      section: z.string().trim().min(1).max(20).optional(),
      status: enrolmentStatusSchema.optional(),
      schoolId: z.string().trim().min(1).max(100).optional(),
    })
    .strict(),
)

export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(100),
})

export const attendanceDateParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(100),
  date: dateOnlySchema,
})

export const recordAttendanceSchema = z
  .object({
    date: notFutureDateSchema,
    status: attendanceStatusSchema,
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const updateAttendanceSchema = z
  .object({
    status: attendanceStatusSchema,
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const attendanceHistoryQuerySchema = z
  .object({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    status: attendanceStatusSchema.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to'],
        message: 'to must be on or after from',
      })
    }
  })

export const createDropoutSchema = z
  .object({
    dropoutDate: notFutureDateSchema,
    reasonCategory: dropoutReasonSchema,
    verificationStatus: verificationStatusSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const updateDropoutSchema = z
  .object({
    reasonCategory: dropoutReasonSchema.optional(),
    verificationStatus: verificationStatusSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((value) => value.reasonCategory !== undefined || value.verificationStatus !== undefined, {
    message: 'At least one of reasonCategory or verificationStatus is required',
  })

export const dropoutParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(100),
  dropoutId: z.string().trim().min(1).max(100),
})

export const createReEnrolmentSchema = z
  .object({
    reEnrolmentDate: notFutureDateSchema,
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const createFollowUpSchema = z
  .object({
    promptedBy: followUpPromptSchema.optional(),
    dropoutRecordId: z.string().trim().min(1).max(100).optional(),
    date: notFutureDateSchema,
    responsibleStaff: z.string().trim().min(1).max(200),
    actionTaken: z.string().trim().min(1).max(2000),
    outcome: followUpOutcomeSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.promptedBy === 'dropout' && !value.dropoutRecordId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dropoutRecordId'],
        message: 'dropoutRecordId is required when promptedBy is dropout',
      })
    }
    if (value.promptedBy === 'irregular-attendance' && value.dropoutRecordId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dropoutRecordId'],
        message: 'dropoutRecordId is not allowed for irregular-attendance follow-ups',
      })
    }
    if (!value.promptedBy && value.dropoutRecordId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dropoutRecordId'],
        message: 'dropoutRecordId requires promptedBy to be dropout',
      })
    }
  })

export const updateFollowUpSchema = z
  .object({
    outcome: followUpOutcomeSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((value) => value.outcome !== undefined || value.notes !== undefined, {
    message: 'At least one of outcome or notes is required',
  })

export const followUpParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(100),
  followUpId: z.string().trim().min(1).max(100),
})

export const welfareAlertsQuerySchema = z.preprocess(
  normalizeClassQuery,
  z
    .object({
      className: z.string().trim().min(1).max(50).optional(),
      section: z.string().trim().min(1).max(20).optional(),
      schoolId: z.string().trim().min(1).max(100).optional(),
    })
    .strict(),
)

const booleanQuerySchema = z.preprocess((value) => {
  if (value === 'true' || value === true) return true
  if (value === 'false' || value === false) return false
  return value
}, z.boolean())

export const followUpQueueQuerySchema = z.preprocess(
  normalizeClassQuery,
  z
    .object({
      ...paginationFields,
      studentId: z.string().trim().min(1).max(100).optional(),
      outcome: followUpOutcomeSchema.optional(),
      open: booleanQuerySchema.optional(),
      className: z.string().trim().min(1).max(50).optional(),
      section: z.string().trim().min(1).max(20).optional(),
      schoolId: z.string().trim().min(1).max(100).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      if (value.open === true && value.outcome && value.outcome !== 'pending') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['outcome'],
          message: 'open=true only applies to pending follow-ups',
        })
      }
    }),
)

export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>
export type CreateStudentInput = z.infer<typeof createStudentSchema>
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>
export type RecordAttendanceInput = z.infer<typeof recordAttendanceSchema>
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>
export type AttendanceHistoryQuery = z.infer<typeof attendanceHistoryQuerySchema>
export type CreateDropoutInput = z.infer<typeof createDropoutSchema>
export type UpdateDropoutInput = z.infer<typeof updateDropoutSchema>
export type CreateReEnrolmentInput = z.infer<typeof createReEnrolmentSchema>
export type CreateFollowUpInput = z.infer<typeof createFollowUpSchema>
export type UpdateFollowUpInput = z.infer<typeof updateFollowUpSchema>
export type WelfareAlertsQuery = z.infer<typeof welfareAlertsQuerySchema>
export type FollowUpQueueQuery = z.infer<typeof followUpQueueQuerySchema>

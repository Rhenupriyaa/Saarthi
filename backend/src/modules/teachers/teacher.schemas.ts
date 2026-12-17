import { z } from 'zod'
import { getLocalTodayDateOnly, isValidDateOnly } from '../../utils/dates.js'
import { normalizeEnumAlias } from '../../utils/enums.js'
import {
  updateSchoolSettingsSchema,
  type UpdateSchoolSettingsInput,
} from '../settings/settings.schemas.js'
import {
  ACTIVITY_REPORT_STATUS_ALIASES,
  ACTIVITY_STATUS_ALIASES,
  API_ACTIVITY_REPORT_STATUSES,
  API_ACTIVITY_STATUSES,
  API_ASSIGNMENT_STATUSES,
  API_LEAVE_TYPES,
  API_TEACHER_ATTENDANCE_STATUSES,
  ASSIGNMENT_STATUS_ALIASES,
  LEAVE_TYPE_ALIASES,
  TEACHER_ATTENDANCE_ALIASES,
} from './teacher.constants.js'

export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine(isValidDateOnly, 'Invalid calendar date')

export const notFutureDateSchema = dateOnlySchema.refine(
  (value) => value <= getLocalTodayDateOnly(),
  'Date cannot be in the future',
)

export const teacherAttendanceStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, TEACHER_ATTENDANCE_ALIASES),
  z.enum(API_TEACHER_ATTENDANCE_STATUSES),
)

export const leaveTypeSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, LEAVE_TYPE_ALIASES),
  z.enum(API_LEAVE_TYPES),
)

export const activityStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, ACTIVITY_STATUS_ALIASES),
  z.enum(API_ACTIVITY_STATUSES),
)

export const assignmentStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, ASSIGNMENT_STATUS_ALIASES),
  z.enum(API_ASSIGNMENT_STATUSES),
)

export const activityReportStatusSchema = z.preprocess(
  (value) => normalizeEnumAlias(value, ACTIVITY_REPORT_STATUS_ALIASES),
  z.enum(API_ACTIVITY_REPORT_STATUSES),
)

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const booleanQuerySchema = z.preprocess((value) => {
  if (value === 'true' || value === true) return true
  if (value === 'false' || value === false) return false
  return value
}, z.boolean())

function normalizeTeacherBody(raw: unknown): unknown {
  if (!isPlainObject(raw)) return raw
  const body = { ...raw }
  if (body.teacherCode === undefined && body.teacherId !== undefined) {
    body.teacherCode = body.teacherId
  }
  delete body.teacherId
  if (body.isAuthorisedSchoolLead === undefined) {
    if (body.isLead !== undefined) body.isAuthorisedSchoolLead = body.isLead
    else if (body.isSchoolLead !== undefined) {
      body.isAuthorisedSchoolLead = body.isSchoolLead
    }
  }
  delete body.isLead
  delete body.isSchoolLead
  return body
}

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}

const stringArraySchema = (maxItems: number) =>
  z
    .array(z.string().trim().min(1).max(100))
    .max(maxItems)
    .transform((items) => Array.from(new Set(items)))

export const listTeachersQuerySchema = z.preprocess(
  (raw) => {
    if (!isPlainObject(raw)) return raw
    const query = { ...raw }
    if (query.assignedClass === undefined && query.className !== undefined) {
      query.assignedClass = query.className
    }
    delete query.className
    if (query.search === undefined && query.q !== undefined) {
      query.search = query.q
    }
    delete query.q
    if (query.status === undefined && query.availability !== undefined) {
      query.status = query.availability
    }
    delete query.availability
    if (query.isSchoolLead === undefined && query.isLead !== undefined) {
      query.isSchoolLead = query.isLead
    }
    delete query.isLead
    return query
  },
  z
    .object({
      ...paginationFields,
      search: z.string().trim().min(1).max(100).optional(),
      subject: z.string().trim().min(1).max(100).optional(),
      assignedClass: z.string().trim().min(1).max(100).optional(),
      status: teacherAttendanceStatusSchema.optional(),
      date: dateOnlySchema.optional(),
      isSchoolLead: booleanQuerySchema.optional(),
      isActive: booleanQuerySchema.optional(),
      schoolId: z.string().trim().min(1).max(100).optional(),
    })
    .strict(),
)

export const teacherParamsSchema = z.object({
  teacherId: z.string().trim().min(1).max(100),
})

export const createTeacherSchema = z.preprocess(
  normalizeTeacherBody,
  z
    .object({
      name: z.string().trim().min(2, 'Teacher name is required').max(150),
      email: z.string().trim().email('A valid email address is required').max(254),
      password: z.string().min(8, 'Password must be at least 8 characters').max(200),
      teacherCode: z.string().trim().min(1, 'Teacher code is required').max(50),
      subjects: z.array(z.string().trim().min(1).max(100)).min(1).max(30),
      assignedClasses: stringArraySchema(100).optional().default([]),
      contactNumber: z.string().trim().min(3, 'Contact number is required').max(30),
      isAuthorisedSchoolLead: z.boolean().optional().default(false),
    })
    .strict(),
)

export const updateTeacherSchema = z.preprocess(
  normalizeTeacherBody,
  z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      email: z.string().trim().email('A valid email address is required').max(254).optional(),
      password: z.string().min(8, 'Password must be at least 8 characters').max(200).optional(),
      teacherCode: z.string().trim().min(1).max(50).optional(),
      subjects: z.array(z.string().trim().min(1).max(100)).min(1).max(30).optional(),
      assignedClasses: stringArraySchema(100).optional(),
      contactNumber: z.string().trim().min(3).max(30).optional(),
      isAuthorisedSchoolLead: z.boolean().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
      message: 'At least one teacher field is required',
    }),
)

export const updateLeadStatusSchema = z.preprocess(
  (raw) => {
    if (!isPlainObject(raw)) return raw
    const body = { ...raw }
    if (body.isAuthorisedSchoolLead === undefined && body.isLead !== undefined) {
      body.isAuthorisedSchoolLead = body.isLead
    }
    if (
      body.isAuthorisedSchoolLead === undefined &&
      body.isSchoolLead !== undefined
    ) {
      body.isAuthorisedSchoolLead = body.isSchoolLead
    }
    delete body.isLead
    delete body.isSchoolLead
    return body
  },
  z
    .object({
      isAuthorisedSchoolLead: z.boolean(),
    })
    .strict(),
)

export const updateAssignedClassesSchema = z
  .object({
    assignedClasses: stringArraySchema(100),
  })
  .strict()

export const recordTeacherAttendanceSchema = z
  .object({
    date: notFutureDateSchema,
    status: teacherAttendanceStatusSchema,
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const updateTeacherAttendanceSchema = z
  .object({
    status: teacherAttendanceStatusSchema,
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const teacherAttendanceDateParamsSchema = z.object({
  teacherId: z.string().trim().min(1).max(100),
  date: dateOnlySchema,
})

export const teacherAttendanceHistoryQuerySchema = z
  .object({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    status: teacherAttendanceStatusSchema.optional(),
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

export const schoolTeacherAttendanceQuerySchema = z
  .object({
    date: dateOnlySchema.default(() => getLocalTodayDateOnly()),
    schoolId: z.string().trim().min(1).max(100).optional(),
  })
  .strict()

export const createLeaveSchema = z
  .object({
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
    leaveType: leaveTypeSchema,
    reason: z.string().trim().max(1000).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.startDate > value.endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be on or after start date',
      })
      return
    }
    const start = new Date(`${value.startDate}T00:00:00.000Z`).getTime()
    const end = new Date(`${value.endDate}T00:00:00.000Z`).getTime()
    const days = Math.floor((end - start) / 86_400_000) + 1
    if (days > 366) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'Leave period cannot exceed 366 days',
      })
    }
  })

export const leaveHistoryQuerySchema = z
  .object({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    leaveType: leaveTypeSchema.optional(),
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

export const teacherAvailabilityQuerySchema = z
  .object({
    date: dateOnlySchema.default(() => getLocalTodayDateOnly()),
  })
  .strict()

export const schoolAvailabilityQuerySchema = z
  .object({
    date: dateOnlySchema.default(() => getLocalTodayDateOnly()),
    schoolId: z.string().trim().min(1).max(100).optional(),
  })
  .strict()

export const leaveParamsSchema = z.object({
  teacherId: z.string().trim().min(1).max(100),
  leaveId: z.string().trim().min(1).max(100),
})

export const staffingQuerySchema = z
  .object({
    date: dateOnlySchema.default(() => getLocalTodayDateOnly()),
    schoolId: z.string().trim().min(1).max(100).optional(),
  })
  .strict()

export const staffingRangeQuerySchema = z
  .object({
    from: dateOnlySchema,
    to: dateOnlySchema,
    schoolId: z.string().trim().min(1).max(100).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.from > value.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to'],
        message: 'to must be on or after from',
      })
      return
    }
    const start = new Date(`${value.from}T00:00:00.000Z`).getTime()
    const end = new Date(`${value.to}T00:00:00.000Z`).getTime()
    const days = Math.floor((end - start) / 86_400_000) + 1
    if (days > 62) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to'],
        message: 'Staffing range cannot exceed 62 days',
      })
    }
  })

export const updateStaffingSettingsSchema = updateSchoolSettingsSchema

// ─── External duties and activity reports ────────────────────────────────────

export const externalDutyParamsSchema = z.object({
  activityId: z.string().trim().min(1).max(100),
})

export const assignmentParamsSchema = z.object({
  activityId: z.string().trim().min(1).max(100),
  assignmentId: z.string().trim().min(1).max(100),
})

export const listExternalDutiesQuerySchema = z.preprocess(
  (raw) => {
    if (!isPlainObject(raw)) return raw
    const query = { ...raw }
    if (query.search === undefined && query.q !== undefined) query.search = query.q
    delete query.q
    if (query.from === undefined && query.startDate !== undefined) query.from = query.startDate
    delete query.startDate
    if (query.to === undefined && query.endDate !== undefined) query.to = query.endDate
    delete query.endDate
    return query
  },
  z
    .object({
      ...paginationFields,
      search: z.string().trim().min(1).max(100).optional(),
      status: activityStatusSchema.optional(),
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      teacherId: z.string().trim().min(1).max(100).optional(),
      schoolId: z.string().trim().min(1).max(100).optional(),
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
    }),
)

const externalDutyFields = {
  title: z.string().trim().min(2, 'Title is required').max(200),
  organisingInstitution: z.string().trim().min(2, 'Organising institution is required').max(200),
  purpose: z.string().trim().min(2, 'Purpose is required').max(2000),
  location: z.string().trim().min(2, 'Location is required').max(300),
  startDate: dateOnlySchema,
  endDate: dateOnlySchema,
}

function validateDutyDates(value: { startDate: string; endDate: string }, ctx: z.RefinementCtx) {
  if (value.startDate > value.endDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'End date must be on or after start date',
    })
    return
  }
  const start = new Date(`${value.startDate}T00:00:00.000Z`).getTime()
  const end = new Date(`${value.endDate}T00:00:00.000Z`).getTime()
  const days = Math.floor((end - start) / 86_400_000) + 1
  if (days > 180) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'External duty period cannot exceed 180 days',
    })
  }
}

export const createExternalDutySchema = z
  .object({
    ...externalDutyFields,
    schoolId: z.string().trim().min(1).max(100).optional(),
    // Accepted for compatibility with existing UI submissions; server always records req.authUser.
    submittedBy: z.string().trim().min(1).max(150).optional(),
  })
  .strict()
  .superRefine(validateDutyDates)

export const updateExternalDutySchema = z
  .object({
    title: externalDutyFields.title.optional(),
    organisingInstitution: externalDutyFields.organisingInstitution.optional(),
    purpose: externalDutyFields.purpose.optional(),
    location: externalDutyFields.location.optional(),
    startDate: dateOnlySchema.optional(),
    endDate: dateOnlySchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one activity field is required',
  })

const overrideReasonSchema = z.string().trim().min(3, 'Override reason must be at least 3 characters').max(1000)

export const assignTeachersSchema = z.preprocess(
  (raw) => {
    if (!isPlainObject(raw)) return raw
    const body = { ...raw }
    if (body.teacherIds === undefined && body.teacherId !== undefined) {
      body.teacherIds = [body.teacherId]
    }
    delete body.teacherId
    if (isPlainObject(body.overrideOptions)) {
      const options = body.overrideOptions
      if (body.staffingOverrideReason === undefined) {
        if (options.staffingReason !== undefined) {
          body.staffingOverrideReason = options.staffingReason
        } else if (options.staffingOverrideReason !== undefined) {
          body.staffingOverrideReason = options.staffingOverrideReason
        }
      }
      if (body.conflictOverrideReason === undefined) {
        if (options.conflictReason !== undefined) {
          body.conflictOverrideReason = options.conflictReason
        } else if (options.conflictOverrideReason !== undefined) {
          body.conflictOverrideReason = options.conflictOverrideReason
        }
      }
      delete body.overrideOptions
    }
    if (
      body.staffingOverrideReason === undefined &&
      body.staffingReason !== undefined
    ) {
      body.staffingOverrideReason = body.staffingReason
    }
    if (
      body.conflictOverrideReason === undefined &&
      body.conflictReason !== undefined
    ) {
      body.conflictOverrideReason = body.conflictReason
    }
    delete body.staffingReason
    delete body.conflictReason
    return body
  },
  z
    .object({
      teacherIds: z
        .array(z.string().trim().min(1).max(100))
        .min(1, 'Select at least one teacher')
        .max(50)
        .transform((ids) => Array.from(new Set(ids))),
      staffingOverrideReason: overrideReasonSchema.optional(),
      conflictOverrideReason: overrideReasonSchema.optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      if (
        value.staffingOverrideReason !== undefined &&
        value.staffingOverrideReason.length < 3
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['staffingOverrideReason'],
          message: 'Staffing override reason is required',
        })
      }
    }),
)

export const updateAssignmentSchema = z
  .object({
    status: assignmentStatusSchema.optional(),
    completionNotes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine(
    (value) => value.status !== undefined || value.completionNotes !== undefined,
    { message: 'At least one of status or completionNotes is required' },
  )

export const activityReportParamsSchema = z.object({
  reportId: z.string().trim().min(1).max(100),
})

export const listActivityReportsQuerySchema = z.preprocess(
  (raw) => {
    if (!isPlainObject(raw)) return raw
    const query = { ...raw }
    if (query.search === undefined && query.q !== undefined) query.search = query.q
    delete query.q
    return query
  },
  z
    .object({
      ...paginationFields,
      search: z.string().trim().min(1).max(100).optional(),
      category: z.string().trim().min(1).max(100).optional(),
      status: activityReportStatusSchema.optional(),
      from: dateOnlySchema.optional(),
      to: dateOnlySchema.optional(),
      mine: booleanQuerySchema.optional(),
      schoolId: z.string().trim().min(1).max(100).optional(),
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
    }),
)

const reportFields = {
  title: z.string().trim().min(2, 'Title is required').max(200),
  description: z.string().trim().min(2, 'Description is required').max(4000),
  date: notFutureDateSchema,
  category: z.string().trim().min(1, 'Category is required').max(100),
  details: z.string().trim().max(4000).optional(),
}

export const createActivityReportSchema = z
  .object({
    ...reportFields,
    schoolId: z.string().trim().min(1).max(100).optional(),
  })
  .strict()

export const updateActivityReportSchema = z
  .object({
    title: reportFields.title.optional(),
    description: reportFields.description.optional(),
    date: notFutureDateSchema.optional(),
    category: reportFields.category.optional(),
    details: z.string().trim().max(4000).optional(),
    status: activityReportStatusSchema.optional(),
    reviewNotes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one activity report field is required',
  })

export const reviewActivityReportSchema = z
  .object({
    status: activityReportStatusSchema,
    reviewNotes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const activityCalendarQuerySchema = z
  .object({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    status: activityStatusSchema.optional(),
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

export const activityReportCalendarQuerySchema = z
  .object({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    status: activityReportStatusSchema.optional(),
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

export type ListTeachersQuery = z.infer<typeof listTeachersQuerySchema>
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>
export type UpdateAssignedClassesInput = z.infer<typeof updateAssignedClassesSchema>
export type RecordTeacherAttendanceInput = z.infer<typeof recordTeacherAttendanceSchema>
export type UpdateTeacherAttendanceInput = z.infer<typeof updateTeacherAttendanceSchema>
export type TeacherAttendanceHistoryQuery = z.infer<
  typeof teacherAttendanceHistoryQuerySchema
>
export type SchoolTeacherAttendanceQuery = z.infer<
  typeof schoolTeacherAttendanceQuerySchema
>
export type CreateLeaveInput = z.infer<typeof createLeaveSchema>
export type LeaveHistoryQuery = z.infer<typeof leaveHistoryQuerySchema>
export type TeacherAvailabilityQuery = z.infer<typeof teacherAvailabilityQuerySchema>
export type SchoolAvailabilityQuery = z.infer<typeof schoolAvailabilityQuerySchema>
export type StaffingQuery = z.infer<typeof staffingQuerySchema>
export type StaffingRangeQuery = z.infer<typeof staffingRangeQuerySchema>
export type UpdateStaffingSettingsInput = UpdateSchoolSettingsInput
export type ListExternalDutiesQuery = z.infer<typeof listExternalDutiesQuerySchema>
export type CreateExternalDutyInput = z.infer<typeof createExternalDutySchema>
export type UpdateExternalDutyInput = z.infer<typeof updateExternalDutySchema>
export type AssignTeachersInput = z.infer<typeof assignTeachersSchema>
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>
export type ListActivityReportsQuery = z.infer<typeof listActivityReportsQuerySchema>
export type CreateActivityReportInput = z.infer<typeof createActivityReportSchema>
export type UpdateActivityReportInput = z.infer<typeof updateActivityReportSchema>
export type ReviewActivityReportInput = z.infer<typeof reviewActivityReportSchema>
export type ActivityCalendarQuery = z.infer<typeof activityCalendarQuerySchema>
export type ActivityReportCalendarQuery = z.infer<
  typeof activityReportCalendarQuerySchema
>

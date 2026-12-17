import { z } from 'zod'

export const SCHOOL_SETTINGS_DEFAULTS = {
  minimumStaffingHeadcount: 5,
  irregularAbsenceConsecutiveDays: 3,
  irregularAbsenceRollingDays: 5,
  irregularAbsenceRollingWindowDays: 30,
} as const

const schoolIdField = z.string().trim().min(1).max(100).optional()

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}

export const settingsQuerySchema = z
  .object({
    schoolId: schoolIdField,
  })
  .strict()

export const settingsAuditsQuerySchema = z
  .object({
    ...paginationFields,
    schoolId: schoolIdField,
  })
  .strict()

export const updateSchoolSettingsSchema = z
  .object({
    schoolName: z.string().trim().min(1, 'School name cannot be empty').max(200).optional(),
    minimumStaffingHeadcount: z.coerce
      .number()
      .int()
      .min(1, 'Minimum staffing headcount must be at least 1')
      .max(500)
      .optional(),
    irregularAbsenceConsecutiveDays: z.coerce
      .number()
      .int()
      .min(1, 'Consecutive absence threshold must be at least 1 day')
      .max(30)
      .optional(),
    irregularAbsenceRollingDays: z.coerce
      .number()
      .int()
      .min(1, 'Rolling absence threshold must be at least 1 day')
      .max(60)
      .optional(),
    irregularAbsenceRollingWindowDays: z.coerce
      .number()
      .int()
      .min(1, 'Rolling window must be at least 1 day')
      .max(180)
      .optional(),
    notes: z.string().trim().max(1000).optional(),
    schoolId: schoolIdField,
  })
  .strict()
  .superRefine((value, ctx) => {
    const settingKeys = [
      'schoolName',
      'minimumStaffingHeadcount',
      'irregularAbsenceConsecutiveDays',
      'irregularAbsenceRollingDays',
      'irregularAbsenceRollingWindowDays',
    ] as const
    const hasSetting = settingKeys.some((key) => value[key] !== undefined)
    if (!hasSetting) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one school setting field is required',
      })
    }
    if (
      value.irregularAbsenceRollingDays !== undefined &&
      value.irregularAbsenceRollingWindowDays !== undefined &&
      value.irregularAbsenceRollingWindowDays < value.irregularAbsenceRollingDays
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['irregularAbsenceRollingWindowDays'],
        message: 'Rolling window duration must be at least equal to the rolling absence threshold',
      })
    }
  })

export type SettingsQuery = z.infer<typeof settingsQuerySchema>
export type SettingsAuditsQuery = z.infer<typeof settingsAuditsQuerySchema>
export type UpdateSchoolSettingsInput = z.infer<typeof updateSchoolSettingsSchema>

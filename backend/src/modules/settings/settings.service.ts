import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import {
  assertAuthorisedSchoolLead,
  assertSchoolQueryMatch,
} from '../teachers/teacher.access.js'
import {
  SCHOOL_SETTINGS_DEFAULTS,
  type SettingsAuditsQuery,
  type SettingsQuery,
  type UpdateSchoolSettingsInput,
} from './settings.schemas.js'

const schoolSettingsSelect = {
  id: true,
  name: true,
  minimumStaffingHeadcount: true,
  irregularAbsenceConsecutiveDays: true,
  irregularAbsenceRollingDays: true,
  irregularAbsenceRollingWindowDays: true,
  updatedAt: true,
} satisfies Prisma.SchoolSelect

type SchoolSettingsRecord = Prisma.SchoolGetPayload<{
  select: typeof schoolSettingsSelect
}>

export const settingsAuditInclude = {
  changedBy: { select: { id: true, name: true } },
} satisfies Prisma.StaffingSettingsAuditEntryInclude

export type SettingsAuditRecord = Prisma.StaffingSettingsAuditEntryGetPayload<{
  include: typeof settingsAuditInclude
}>

function serializeSettings(school: SchoolSettingsRecord) {
  return {
    schoolId: school.id,
    schoolName: school.name,
    minimumStaffingHeadcount: school.minimumStaffingHeadcount,
    irregularAbsenceConsecutiveDays: school.irregularAbsenceConsecutiveDays,
    irregularAbsenceRollingDays: school.irregularAbsenceRollingDays,
    irregularAbsenceRollingWindowDays: school.irregularAbsenceRollingWindowDays,
    updatedAt: school.updatedAt.toISOString(),
  }
}

function serializeThresholds(school: SchoolSettingsRecord) {
  return {
    minimumStaffingHeadcount: school.minimumStaffingHeadcount,
    irregularAbsenceConsecutiveDays: school.irregularAbsenceConsecutiveDays,
    irregularAbsenceRollingDays: school.irregularAbsenceRollingDays,
    irregularAbsenceRollingWindowDays: school.irregularAbsenceRollingWindowDays,
  }
}

export function serializeSettingsAudit(audit: SettingsAuditRecord) {
  return {
    id: audit.id,
    schoolId: audit.schoolId,
    previousMinimumStaffingHeadcount: audit.previousMinimumStaffingHeadcount,
    updatedMinimumStaffingHeadcount: audit.updatedMinimumStaffingHeadcount,
    previousSchoolName: audit.previousSchoolName ?? null,
    updatedSchoolName: audit.updatedSchoolName ?? null,
    previousIrregularAbsenceConsecutiveDays:
      audit.previousIrregularAbsenceConsecutiveDays ?? null,
    updatedIrregularAbsenceConsecutiveDays:
      audit.updatedIrregularAbsenceConsecutiveDays ?? null,
    previousIrregularAbsenceRollingDays:
      audit.previousIrregularAbsenceRollingDays ?? null,
    updatedIrregularAbsenceRollingDays:
      audit.updatedIrregularAbsenceRollingDays ?? null,
    previousIrregularAbsenceRollingWindowDays:
      audit.previousIrregularAbsenceRollingWindowDays ?? null,
    updatedIrregularAbsenceRollingWindowDays:
      audit.updatedIrregularAbsenceRollingWindowDays ?? null,
    changedFields: audit.changedFields,
    notes: audit.notes ?? null,
    changedById: audit.changedById,
    changedByName: audit.changedBy.name,
    changedAt: audit.changedAt.toISOString(),
  }
}

export async function getSchoolSettings(
  user: AuthenticatedUser,
  query: SettingsQuery = {},
) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, query.schoolId)

  const school = await prisma.school.findUnique({
    where: { id: user.school.id },
    select: schoolSettingsSelect,
  })
  if (!school) {
    throw new AppError('School not found', 404, 'NOT_FOUND')
  }

  return {
    settings: serializeSettings(school),
    thresholds: serializeThresholds(school),
    defaults: SCHOOL_SETTINGS_DEFAULTS,
  }
}

export async function updateSchoolSettings(
  user: AuthenticatedUser,
  input: UpdateSchoolSettingsInput,
) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, input.schoolId)

  const result = await prisma.$transaction(async (tx) => {
    const school = await tx.school.findUnique({
      where: { id: user.school.id },
      select: schoolSettingsSelect,
    })
    if (!school) {
      throw new AppError('School not found', 404, 'NOT_FOUND')
    }

    const next = {
      name: input.schoolName ?? school.name,
      minimumStaffingHeadcount:
        input.minimumStaffingHeadcount ?? school.minimumStaffingHeadcount,
      irregularAbsenceConsecutiveDays:
        input.irregularAbsenceConsecutiveDays ??
        school.irregularAbsenceConsecutiveDays,
      irregularAbsenceRollingDays:
        input.irregularAbsenceRollingDays ?? school.irregularAbsenceRollingDays,
      irregularAbsenceRollingWindowDays:
        input.irregularAbsenceRollingWindowDays ??
        school.irregularAbsenceRollingWindowDays,
    }

    if (next.irregularAbsenceRollingWindowDays < next.irregularAbsenceRollingDays) {
      throw new AppError(
        'Rolling window duration must be at least equal to the rolling absence threshold',
        400,
        'INVALID_SETTINGS',
      )
    }

    const changedFields: string[] = []
    if (next.name !== school.name) changedFields.push('schoolName')
    if (next.minimumStaffingHeadcount !== school.minimumStaffingHeadcount) {
      changedFields.push('minimumStaffingHeadcount')
    }
    if (
      next.irregularAbsenceConsecutiveDays !==
      school.irregularAbsenceConsecutiveDays
    ) {
      changedFields.push('irregularAbsenceConsecutiveDays')
    }
    if (next.irregularAbsenceRollingDays !== school.irregularAbsenceRollingDays) {
      changedFields.push('irregularAbsenceRollingDays')
    }
    if (
      next.irregularAbsenceRollingWindowDays !==
      school.irregularAbsenceRollingWindowDays
    ) {
      changedFields.push('irregularAbsenceRollingWindowDays')
    }

    const updated = await tx.school.update({
      where: { id: school.id },
      data: next,
      select: schoolSettingsSelect,
    })

    const audit = await tx.staffingSettingsAuditEntry.create({
      data: {
        schoolId: school.id,
        previousMinimumStaffingHeadcount: school.minimumStaffingHeadcount,
        updatedMinimumStaffingHeadcount: next.minimumStaffingHeadcount,
        previousSchoolName: school.name,
        updatedSchoolName: next.name,
        previousIrregularAbsenceConsecutiveDays:
          school.irregularAbsenceConsecutiveDays,
        updatedIrregularAbsenceConsecutiveDays:
          next.irregularAbsenceConsecutiveDays,
        previousIrregularAbsenceRollingDays:
          school.irregularAbsenceRollingDays,
        updatedIrregularAbsenceRollingDays: next.irregularAbsenceRollingDays,
        previousIrregularAbsenceRollingWindowDays:
          school.irregularAbsenceRollingWindowDays,
        updatedIrregularAbsenceRollingWindowDays:
          next.irregularAbsenceRollingWindowDays,
        changedFields,
        changedById: user.id,
        notes: input.notes ?? null,
      },
      include: settingsAuditInclude,
    })

    return { school: updated, audit }
  })

  return {
    settings: serializeSettings(result.school),
    thresholds: serializeThresholds(result.school),
    defaults: SCHOOL_SETTINGS_DEFAULTS,
    audit: serializeSettingsAudit(result.audit),
  }
}

export async function listSchoolSettingsAudits(
  user: AuthenticatedUser,
  query: SettingsAuditsQuery = { page: 1, limit: 20 },
) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, query.schoolId)

  const where: Prisma.StaffingSettingsAuditEntryWhereInput = {
    schoolId: user.school.id,
  }
  const skip = (query.page - 1) * query.limit
  const [audits, total] = await Promise.all([
    prisma.staffingSettingsAuditEntry.findMany({
      where,
      include: settingsAuditInclude,
      orderBy: { changedAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.staffingSettingsAuditEntry.count({ where }),
  ])

  return {
    schoolId: user.school.id,
    audits: audits.map(serializeSettingsAudit),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      hasNextPage: query.page * query.limit < total,
      hasPreviousPage: query.page > 1,
    },
  }
}

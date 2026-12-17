import type { AuthenticatedUser } from '../../types/auth.js'
import { parseDateOnly } from '../../utils/dates.js'
import {
  getSchoolSettings,
  listSchoolSettingsAudits,
  updateSchoolSettings,
} from '../settings/settings.service.js'
import { assertAuthorisedSchoolLead, assertSchoolQueryMatch, isAuthorisedSchoolLead } from './teacher.access.js'
import type {
  StaffingQuery,
  StaffingRangeQuery,
  UpdateStaffingSettingsInput,
} from './teacher.schemas.js'
import {
  calculateStaffingForDate,
  loadStaffingContext,
} from './staffing.utils.js'

export async function getStaffingForDate(user: AuthenticatedUser, query: StaffingQuery) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, query.schoolId)
  const context = await loadStaffingContext(user.school.id, query.date, query.date)
  const staffing = calculateStaffingForDate(context, query.date)
  return {
    schoolId: user.school.id,
    schoolName: context.schoolName,
    ...staffing,
    staffing,
  }
}

export async function getStaffingRange(user: AuthenticatedUser, query: StaffingRangeQuery) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, query.schoolId)
  const context = await loadStaffingContext(user.school.id, query.from, query.to)

  const days = []
  const start = parseDateOnly(query.from)
  const end = parseDateOnly(query.to)
  const cursor = new Date(start)
  while (cursor <= end && days.length < 62) {
    const date = cursor.toISOString().slice(0, 10)
    days.push(calculateStaffingForDate(context, date))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  return {
    schoolId: user.school.id,
    schoolName: context.schoolName,
    from: query.from,
    to: query.to,
    minimumStaffingHeadcount: context.minimumStaffingHeadcount,
    days,
  }
}

export async function getStaffingSettings(user: AuthenticatedUser) {
  const result = await getSchoolSettings(user)
  return result.settings
}

export async function updateStaffingSettings(
  user: AuthenticatedUser,
  input: UpdateStaffingSettingsInput,
) {
  return updateSchoolSettings(user, input)
}

export async function listStaffingAudits(user: AuthenticatedUser) {
  return listSchoolSettingsAudits(user, { page: 1, limit: 100 })
}

export function canOverrideStaffing(user: AuthenticatedUser): boolean {
  return isAuthorisedSchoolLead(user)
}

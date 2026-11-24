// Default school settings — Saarthi (spec FR-121, FR-022)

import type { SchoolSettings } from '@/types/common'

export const defaultSettings: SchoolSettings = {
  schoolName: 'Saarthi Government Upper Primary School',
  minimumStaffingHeadcount: 5,
  irregularAbsenceConsecutiveDays: 3,
  irregularAbsenceRollingDays: 5,
  irregularAbsenceRollingWindowDays: 30,
}

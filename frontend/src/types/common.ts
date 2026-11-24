// Common types: user context, settings, metrics — Saarthi
// Cites: data-model.md PrimaryUserCategory, UserContext, SchoolSettings, StaffingCalculation

// Two primary user categories. School Lead is an elevated permission on teacher accounts.
export type PrimaryUserCategory = 'teacher' | 'volunteer'

export interface UserContext {
  id: string
  name: string
  category: PrimaryUserCategory
  isAuthorisedSchoolLead: boolean
  assignedClasses: string[] // empty for volunteers and school leads (leads see all)
}

export interface SchoolSettings {
  schoolName: string
  minimumStaffingHeadcount: number        // default 5
  irregularAbsenceConsecutiveDays: number // default 3
  irregularAbsenceRollingDays: number     // default 5
  irregularAbsenceRollingWindowDays: number // default 30
}

export interface StaffingCalculation {
  date: string
  totalTeachers: number
  presentOnSite: number
  onExternalDuty: number
  onLeave: number
  absent: number
  isStaffingWarningTriggered: boolean
  deficitCount: number
}

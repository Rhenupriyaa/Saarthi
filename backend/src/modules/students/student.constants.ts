import {
  DropoutReasonCategory,
  FollowUpOutcome,
  FollowUpPrompt,
  StudentAttendanceStatus,
  StudentEnrolmentStatus,
  StudentGender,
  VerificationStatus,
} from '@prisma/client'

export const API_ENROLMENT_STATUSES = ['enrolled', 'dropped-out', 'graduated'] as const
export type ApiEnrolmentStatus = (typeof API_ENROLMENT_STATUSES)[number]

export const API_ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused'] as const
export type ApiAttendanceStatus = (typeof API_ATTENDANCE_STATUSES)[number]

export const API_GENDERS = ['M', 'F', 'Other'] as const
export type ApiGender = (typeof API_GENDERS)[number]

export const API_DROPOUT_REASONS = [
  'financial-difficulties',
  'family-problems',
  'child-labour',
  'migration-relocation',
  'lack-parental-support',
  'health-issues',
  'transport-access',
  'early-marriage',
  'academic-difficulties',
  'disengagement',
  'other',
  'unknown',
] as const
export type ApiDropoutReason = (typeof API_DROPOUT_REASONS)[number]

export const API_VERIFICATION_STATUSES = [
  'reported',
  'under-follow-up',
  'verified',
  'unknown',
] as const
export type ApiVerificationStatus = (typeof API_VERIFICATION_STATUSES)[number]

export const API_FOLLOW_UP_PROMPTS = ['dropout', 'irregular-attendance'] as const
export type ApiFollowUpPrompt = (typeof API_FOLLOW_UP_PROMPTS)[number]

export const API_FOLLOW_UP_OUTCOMES = [
  'pending',
  'contacted-rejoining',
  'contacted-resistant',
  'unreachable',
  'resolved',
] as const
export type ApiFollowUpOutcome = (typeof API_FOLLOW_UP_OUTCOMES)[number]

export const ENROLMENT_ALIASES: Record<string, ApiEnrolmentStatus> = {
  ENROLLED: 'enrolled',
  DROPPED_OUT: 'dropped-out',
  GRADUATED: 'graduated',
}

export const ATTENDANCE_ALIASES: Record<string, ApiAttendanceStatus> = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  EXCUSED: 'excused',
}

export const GENDER_ALIASES: Record<string, ApiGender> = {
  M: 'M',
  F: 'F',
  OTHER: 'Other',
}

export const DROPOUT_REASON_ALIASES: Record<string, ApiDropoutReason> = {
  FINANCIAL_DIFFICULTIES: 'financial-difficulties',
  FAMILY_PROBLEMS: 'family-problems',
  CHILD_LABOUR: 'child-labour',
  MIGRATION_RELOCATION: 'migration-relocation',
  LACK_PARENTAL_SUPPORT: 'lack-parental-support',
  HEALTH_ISSUES: 'health-issues',
  TRANSPORT_ACCESS: 'transport-access',
  EARLY_MARRIAGE: 'early-marriage',
  ACADEMIC_DIFFICULTIES: 'academic-difficulties',
  DISENGAGEMENT: 'disengagement',
  OTHER: 'other',
  UNKNOWN: 'unknown',
}

export const VERIFICATION_ALIASES: Record<string, ApiVerificationStatus> = {
  REPORTED: 'reported',
  UNDER_FOLLOW_UP: 'under-follow-up',
  VERIFIED: 'verified',
  UNKNOWN: 'unknown',
}

export const FOLLOW_UP_PROMPT_ALIASES: Record<string, ApiFollowUpPrompt> = {
  DROPOUT: 'dropout',
  IRREGULAR_ATTENDANCE: 'irregular-attendance',
}

export const FOLLOW_UP_OUTCOME_ALIASES: Record<string, ApiFollowUpOutcome> = {
  PENDING: 'pending',
  CONTACTED_REJOINING: 'contacted-rejoining',
  CONTACTED_RESISTANT: 'contacted-resistant',
  UNREACHABLE: 'unreachable',
  RESOLVED: 'resolved',
}

export function normalizeEnumAlias(
  value: unknown,
  aliases: Record<string, string>,
): unknown {
  if (typeof value !== 'string') return value
  const key = value
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, '_')
  return aliases[key] ?? value
}

const TO_API_ENROLMENT: Record<StudentEnrolmentStatus, ApiEnrolmentStatus> = {
  ENROLLED: 'enrolled',
  DROPPED_OUT: 'dropped-out',
  GRADUATED: 'graduated',
}

const TO_API_ATTENDANCE: Record<StudentAttendanceStatus, ApiAttendanceStatus> = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  EXCUSED: 'excused',
}

const TO_API_GENDER: Record<StudentGender, ApiGender> = {
  M: 'M',
  F: 'F',
  OTHER: 'Other',
}

const TO_API_DROPOUT_REASON: Record<DropoutReasonCategory, ApiDropoutReason> = {
  FINANCIAL_DIFFICULTIES: 'financial-difficulties',
  FAMILY_PROBLEMS: 'family-problems',
  CHILD_LABOUR: 'child-labour',
  MIGRATION_RELOCATION: 'migration-relocation',
  LACK_PARENTAL_SUPPORT: 'lack-parental-support',
  HEALTH_ISSUES: 'health-issues',
  TRANSPORT_ACCESS: 'transport-access',
  EARLY_MARRIAGE: 'early-marriage',
  ACADEMIC_DIFFICULTIES: 'academic-difficulties',
  DISENGAGEMENT: 'disengagement',
  OTHER: 'other',
  UNKNOWN: 'unknown',
}

const TO_API_VERIFICATION: Record<VerificationStatus, ApiVerificationStatus> = {
  REPORTED: 'reported',
  UNDER_FOLLOW_UP: 'under-follow-up',
  VERIFIED: 'verified',
  UNKNOWN: 'unknown',
}

const TO_API_FOLLOW_UP_PROMPT: Record<FollowUpPrompt, ApiFollowUpPrompt> = {
  DROPOUT: 'dropout',
  IRREGULAR_ATTENDANCE: 'irregular-attendance',
}

const TO_API_FOLLOW_UP_OUTCOME: Record<FollowUpOutcome, ApiFollowUpOutcome> = {
  PENDING: 'pending',
  CONTACTED_REJOINING: 'contacted-rejoining',
  CONTACTED_RESISTANT: 'contacted-resistant',
  UNREACHABLE: 'unreachable',
  RESOLVED: 'resolved',
}

export const TO_PRISMA_ENROLMENT: Record<ApiEnrolmentStatus, StudentEnrolmentStatus> = {
  enrolled: 'ENROLLED',
  'dropped-out': 'DROPPED_OUT',
  graduated: 'GRADUATED',
}

export const TO_PRISMA_ATTENDANCE: Record<ApiAttendanceStatus, StudentAttendanceStatus> = {
  present: 'PRESENT',
  absent: 'ABSENT',
  late: 'LATE',
  excused: 'EXCUSED',
}

export const TO_PRISMA_GENDER: Record<ApiGender, StudentGender> = {
  M: 'M',
  F: 'F',
  Other: 'OTHER',
}

export const TO_PRISMA_DROPOUT_REASON: Record<ApiDropoutReason, DropoutReasonCategory> = {
  'financial-difficulties': 'FINANCIAL_DIFFICULTIES',
  'family-problems': 'FAMILY_PROBLEMS',
  'child-labour': 'CHILD_LABOUR',
  'migration-relocation': 'MIGRATION_RELOCATION',
  'lack-parental-support': 'LACK_PARENTAL_SUPPORT',
  'health-issues': 'HEALTH_ISSUES',
  'transport-access': 'TRANSPORT_ACCESS',
  'early-marriage': 'EARLY_MARRIAGE',
  'academic-difficulties': 'ACADEMIC_DIFFICULTIES',
  disengagement: 'DISENGAGEMENT',
  other: 'OTHER',
  unknown: 'UNKNOWN',
}

export const TO_PRISMA_VERIFICATION: Record<ApiVerificationStatus, VerificationStatus> = {
  reported: 'REPORTED',
  'under-follow-up': 'UNDER_FOLLOW_UP',
  verified: 'VERIFIED',
  unknown: 'UNKNOWN',
}

export const TO_PRISMA_FOLLOW_UP_PROMPT: Record<ApiFollowUpPrompt, FollowUpPrompt> = {
  dropout: 'DROPOUT',
  'irregular-attendance': 'IRREGULAR_ATTENDANCE',
}

export const TO_PRISMA_FOLLOW_UP_OUTCOME: Record<ApiFollowUpOutcome, FollowUpOutcome> = {
  pending: 'PENDING',
  'contacted-rejoining': 'CONTACTED_REJOINING',
  'contacted-resistant': 'CONTACTED_RESISTANT',
  unreachable: 'UNREACHABLE',
  resolved: 'RESOLVED',
}

export function toApiEnrolmentStatus(value: StudentEnrolmentStatus): ApiEnrolmentStatus {
  return TO_API_ENROLMENT[value]
}

export function toApiAttendanceStatus(value: StudentAttendanceStatus): ApiAttendanceStatus {
  return TO_API_ATTENDANCE[value]
}

export function toApiGender(value: StudentGender): ApiGender {
  return TO_API_GENDER[value]
}

export function toApiDropoutReason(value: DropoutReasonCategory): ApiDropoutReason {
  return TO_API_DROPOUT_REASON[value]
}

export function toApiVerificationStatus(value: VerificationStatus): ApiVerificationStatus {
  return TO_API_VERIFICATION[value]
}

export function toApiFollowUpPrompt(value: FollowUpPrompt): ApiFollowUpPrompt {
  return TO_API_FOLLOW_UP_PROMPT[value]
}

export function toApiFollowUpOutcome(value: FollowUpOutcome): ApiFollowUpOutcome {
  return TO_API_FOLLOW_UP_OUTCOME[value]
}

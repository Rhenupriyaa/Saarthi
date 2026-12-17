import {
  ActivityReportStatus,
  ActivityStatus,
  LeaveType,
  TeacherAssignmentStatus,
  TeacherAttendanceStatus,
} from '@prisma/client'

export const API_TEACHER_ATTENDANCE_STATUSES = [
  'present',
  'external-duty',
  'on-leave',
  'absent',
  'other',
] as const
export type ApiTeacherAttendanceStatus =
  (typeof API_TEACHER_ATTENDANCE_STATUSES)[number]

export const API_LEAVE_TYPES = ['casual', 'medical', 'duty', 'special'] as const
export type ApiLeaveType = (typeof API_LEAVE_TYPES)[number]

export const API_AVAILABILITY_STATUSES = [
  'present',
  'external-duty',
  'on-leave',
  'absent',
  'other',
] as const
export type ApiAvailabilityStatus = (typeof API_AVAILABILITY_STATUSES)[number]

export const API_ACTIVITY_STATUSES = [
  'submitted',
  'confirmed',
  'cancelled',
] as const
export type ApiActivityStatus = (typeof API_ACTIVITY_STATUSES)[number]

export const API_ASSIGNMENT_STATUSES = [
  'confirmed',
  'completed',
  'cancelled',
] as const
export type ApiAssignmentStatus = (typeof API_ASSIGNMENT_STATUSES)[number]

export const API_ACTIVITY_REPORT_STATUSES = [
  'submitted',
  'reviewed',
  'approved',
  'rejected',
] as const
export type ApiActivityReportStatus = (typeof API_ACTIVITY_REPORT_STATUSES)[number]

export const TEACHER_ATTENDANCE_ALIASES: Record<string, ApiTeacherAttendanceStatus> = {
  PRESENT: 'present',
  EXTERNAL_DUTY: 'external-duty',
  ON_LEAVE: 'on-leave',
  ABSENT: 'absent',
  OTHER: 'other',
  DUTY: 'external-duty',
  LEAVE: 'on-leave',
}

export const LEAVE_TYPE_ALIASES: Record<string, ApiLeaveType> = {
  CASUAL: 'casual',
  MEDICAL: 'medical',
  DUTY: 'duty',
  SPECIAL: 'special',
}

export const ACTIVITY_STATUS_ALIASES: Record<string, ApiActivityStatus> = {
  SUBMITTED: 'submitted',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  PUBLISHED: 'confirmed',
}

export const ASSIGNMENT_STATUS_ALIASES: Record<string, ApiAssignmentStatus> = {
  CONFIRMED: 'confirmed',
  COMPLETE: 'completed',
  COMPLETED: 'completed',
  CANCELED: 'cancelled',
  CANCELLED: 'cancelled',
}

export const ACTIVITY_REPORT_STATUS_ALIASES: Record<string, ApiActivityReportStatus> = {
  SUBMITTED: 'submitted',
  REVIEWED: 'reviewed',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

export const TO_PRISMA_TEACHER_ATTENDANCE: Record<
  ApiTeacherAttendanceStatus,
  TeacherAttendanceStatus
> = {
  present: 'PRESENT',
  'external-duty': 'EXTERNAL_DUTY',
  'on-leave': 'ON_LEAVE',
  absent: 'ABSENT',
  other: 'OTHER',
}

export const TO_PRISMA_LEAVE_TYPE: Record<ApiLeaveType, LeaveType> = {
  casual: 'CASUAL',
  medical: 'MEDICAL',
  duty: 'DUTY',
  special: 'SPECIAL',
}

export const TO_PRISMA_ACTIVITY_STATUS: Record<ApiActivityStatus, ActivityStatus> = {
  submitted: 'SUBMITTED',
  confirmed: 'CONFIRMED',
  cancelled: 'CANCELLED',
}

export const TO_PRISMA_ASSIGNMENT_STATUS: Record<
  ApiAssignmentStatus,
  TeacherAssignmentStatus
> = {
  confirmed: 'CONFIRMED',
  completed: 'COMPLETED',
  cancelled: 'CANCELLED',
}

export const TO_PRISMA_ACTIVITY_REPORT_STATUS: Record<
  ApiActivityReportStatus,
  ActivityReportStatus
> = {
  submitted: 'SUBMITTED',
  reviewed: 'REVIEWED',
  approved: 'APPROVED',
  rejected: 'REJECTED',
}

export const TO_API_TEACHER_ATTENDANCE: Record<
  TeacherAttendanceStatus,
  ApiTeacherAttendanceStatus
> = {
  PRESENT: 'present',
  EXTERNAL_DUTY: 'external-duty',
  ON_LEAVE: 'on-leave',
  ABSENT: 'absent',
  OTHER: 'other',
}

export const TO_API_LEAVE_TYPE: Record<LeaveType, ApiLeaveType> = {
  CASUAL: 'casual',
  MEDICAL: 'medical',
  DUTY: 'duty',
  SPECIAL: 'special',
}

export const TO_API_ACTIVITY_STATUS: Record<ActivityStatus, ApiActivityStatus> = {
  SUBMITTED: 'submitted',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
}

export const TO_API_ASSIGNMENT_STATUS: Record<
  TeacherAssignmentStatus,
  ApiAssignmentStatus
> = {
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

export const TO_API_ACTIVITY_REPORT_STATUS: Record<
  ActivityReportStatus,
  ApiActivityReportStatus
> = {
  SUBMITTED: 'submitted',
  REVIEWED: 'reviewed',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

export function toApiTeacherAttendanceStatus(
  value: TeacherAttendanceStatus,
): ApiTeacherAttendanceStatus {
  return TO_API_TEACHER_ATTENDANCE[value]
}

export function toApiLeaveType(value: LeaveType): ApiLeaveType {
  return TO_API_LEAVE_TYPE[value]
}

export function toApiActivityStatus(value: ActivityStatus): ApiActivityStatus {
  return TO_API_ACTIVITY_STATUS[value]
}

export function toApiAssignmentStatus(
  value: TeacherAssignmentStatus,
): ApiAssignmentStatus {
  return TO_API_ASSIGNMENT_STATUS[value]
}

export function toApiActivityReportStatus(
  value: ActivityReportStatus,
): ApiActivityReportStatus {
  return TO_API_ACTIVITY_REPORT_STATUS[value]
}

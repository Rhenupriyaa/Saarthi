import type { Prisma } from '@prisma/client'
import { formatDateOnly } from '../../utils/dates.js'
import {
  toApiActivityReportStatus,
  toApiActivityStatus,
  toApiAssignmentStatus,
  toApiLeaveType,
  toApiTeacherAttendanceStatus,
} from './teacher.constants.js'

export const teacherWithUserSelect = {
  id: true,
  userId: true,
  schoolId: true,
  teacherCode: true,
  subjects: true,
  assignedClasses: true,
  contactNumber: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      category: true,
      isAuthorisedSchoolLead: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  },
  school: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.TeacherProfileSelect

export type TeacherWithUserRecord = Prisma.TeacherProfileGetPayload<{
  select: typeof teacherWithUserSelect
}>

export function serializeTeacher(
  teacher: TeacherWithUserRecord,
  options: { includeSensitive?: boolean } = {},
) {
  const base = {
    id: teacher.id,
    userId: teacher.userId,
    schoolId: teacher.schoolId,
    schoolName: teacher.school.name,
    teacherId: teacher.teacherCode,
    teacherCode: teacher.teacherCode,
    name: teacher.user.name,
    subjects: teacher.subjects,
    assignedClasses: teacher.assignedClasses,
    isSchoolLead: teacher.user.isAuthorisedSchoolLead,
    isAuthorisedSchoolLead: teacher.user.isAuthorisedSchoolLead,
    isActive: teacher.user.isActive,
    createdAt: teacher.createdAt.toISOString(),
    updatedAt: teacher.updatedAt.toISOString(),
  }

  if (!options.includeSensitive) {
    return base
  }

  return {
    ...base,
    email: teacher.user.email,
    contactNumber: teacher.contactNumber,
    userCreatedAt: teacher.user.createdAt.toISOString(),
    userUpdatedAt: teacher.user.updatedAt.toISOString(),
  }
}

export const teacherDirectorySelect = {
  id: true,
  userId: true,
  schoolId: true,
  teacherCode: true,
  subjects: true,
  assignedClasses: true,
  user: {
    select: {
      id: true,
      name: true,
      isAuthorisedSchoolLead: true,
      isActive: true,
    },
  },
} satisfies Prisma.TeacherProfileSelect

export type TeacherDirectoryRecord = Prisma.TeacherProfileGetPayload<{
  select: typeof teacherDirectorySelect
}>

export function serializeTeacherDirectory(teacher: TeacherDirectoryRecord) {
  return {
    id: teacher.id,
    userId: teacher.userId,
    schoolId: teacher.schoolId,
    teacherId: teacher.teacherCode,
    teacherCode: teacher.teacherCode,
    name: teacher.user.name,
    subjects: teacher.subjects,
    assignedClasses: teacher.assignedClasses,
    isSchoolLead: teacher.user.isAuthorisedSchoolLead,
    isAuthorisedSchoolLead: teacher.user.isAuthorisedSchoolLead,
    isActive: teacher.user.isActive,
  }
}

export const teacherAttendanceInclude = {
  teacher: {
    select: {
      id: true,
      teacherCode: true,
      user: { select: { name: true } },
    },
  },
  recordedBy: { select: { id: true, name: true } },
  audits: {
    orderBy: { changedAt: 'asc' },
    include: {
      changedBy: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.TeacherAttendanceEntryInclude

export type TeacherAttendanceRecord = Prisma.TeacherAttendanceEntryGetPayload<{
  include: typeof teacherAttendanceInclude
}>

export function serializeTeacherAttendance(entry: TeacherAttendanceRecord) {
  const audits = entry.audits.map((audit) => ({
    id: audit.id,
    previousStatus: audit.previousStatus
      ? toApiTeacherAttendanceStatus(audit.previousStatus)
      : null,
    updatedStatus: toApiTeacherAttendanceStatus(audit.updatedStatus),
    changedById: audit.changedById,
    changedByName: audit.changedBy.name,
    isSameDayEdit: audit.isSameDayEdit,
    isLeadApproved: audit.isLeadApproved,
    notes: audit.notes ?? null,
    changedAt: audit.changedAt.toISOString(),
  }))
  const latestAudit = audits.at(-1)

  return {
    id: entry.id,
    schoolId: entry.schoolId,
    teacherId: entry.teacherId,
    teacherCode: entry.teacher.teacherCode,
    teacherName: entry.teacher.user.name,
    date: formatDateOnly(entry.date),
    status: toApiTeacherAttendanceStatus(entry.status),
    recordedBy: entry.recordedBy.name,
    recordedById: entry.recordedById,
    recordedByName: entry.recordedBy.name,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    previousStatus: latestAudit?.previousStatus ?? null,
    updatedBy: latestAudit?.changedByName ?? null,
    updatedById: latestAudit?.changedById ?? null,
    isSameDayEdit: latestAudit?.isSameDayEdit ?? false,
    isLeadApproved: latestAudit?.isLeadApproved ?? false,
    notes: latestAudit?.notes ?? null,
    audits,
  }
}

export const leaveRecordInclude = {
  teacher: {
    select: {
      id: true,
      teacherCode: true,
      user: { select: { name: true } },
    },
  },
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.LeaveRecordInclude

export type LeaveRecordWithRelations = Prisma.LeaveRecordGetPayload<{
  include: typeof leaveRecordInclude
}>

export function serializeLeave(leave: LeaveRecordWithRelations) {
  return {
    id: leave.id,
    schoolId: leave.schoolId,
    teacherId: leave.teacherId,
    teacherCode: leave.teacher.teacherCode,
    teacherName: leave.teacher.user.name,
    startDate: formatDateOnly(leave.startDate),
    endDate: formatDateOnly(leave.endDate),
    leaveType: toApiLeaveType(leave.leaveType),
    reason: leave.reason ?? null,
    createdBy: leave.createdBy.name,
    createdById: leave.createdById,
    createdAt: leave.createdAt.toISOString(),
  }
}

export const externalActivityInclude = {
  school: { select: { id: true, name: true } },
  submittedBy: { select: { id: true, name: true, category: true } },
  assignments: {
    orderBy: { confirmedAt: 'asc' },
    include: {
      teacher: {
        select: {
          id: true,
          teacherCode: true,
          subjects: true,
          user: { select: { name: true } },
        },
      },
      confirmedBy: { select: { id: true, name: true } },
      completedBy: { select: { id: true, name: true } },
    },
  },
  audits: {
    orderBy: { changedAt: 'asc' },
    include: {
      changedBy: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.ExternalActivityInclude

export type ExternalActivityWithRelations = Prisma.ExternalActivityGetPayload<{
  include: typeof externalActivityInclude
}>

export function serializeTeacherAssignment(
  assignment: ExternalActivityWithRelations['assignments'][number],
) {
  return {
    id: assignment.id,
    activityId: assignment.activityId,
    schoolId: assignment.schoolId,
    teacherId: assignment.teacherId,
    teacherCode: assignment.teacher.teacherCode,
    teacherName: assignment.teacher.user.name,
    teacherSubjects: assignment.teacher.subjects,
    status: toApiAssignmentStatus(assignment.status),
    confirmedBy: assignment.confirmedBy.name,
    confirmedById: assignment.confirmedById,
    confirmedAt: assignment.confirmedAt.toISOString(),
    completedAt: assignment.completedAt ? assignment.completedAt.toISOString() : null,
    completedBy: assignment.completedBy?.name ?? null,
    completedById: assignment.completedById ?? null,
    completionNotes: assignment.completionNotes ?? null,
    hasStaffingWarningOverride: assignment.hasStaffingWarningOverride,
    staffingOverrideReason: assignment.staffingOverrideReason ?? null,
    hasConflictOverride: assignment.hasConflictOverride,
    conflictOverrideReason: assignment.conflictOverrideReason ?? null,
  }
}

export function serializeExternalActivity(
  activity: ExternalActivityWithRelations,
  options: { includeAudits?: boolean } = {},
) {
  const assignments = activity.assignments.map(serializeTeacherAssignment)
  const assignedTeacherIds = activity.assignments
    .filter((assignment) => assignment.status !== 'CANCELLED')
    .map((assignment) => assignment.teacherId)

  return {
    id: activity.id,
    schoolId: activity.schoolId,
    schoolName: activity.school.name,
    title: activity.title,
    organisingInstitution: activity.organisingInstitution,
    purpose: activity.purpose,
    location: activity.location,
    startDate: formatDateOnly(activity.startDate),
    endDate: formatDateOnly(activity.endDate),
    status: toApiActivityStatus(activity.status),
    submittedBy: activity.submittedBy.name,
    submittedById: activity.submittedById,
    submittedByRole: activity.submittedBy.category === 'TEACHER' ? 'teacher' : 'volunteer',
    submittedAt: activity.submittedAt.toISOString(),
    assignedTeacherIds,
    assignments,
    ...(options.includeAudits
      ? {
          audits: activity.audits.map((audit) => ({
            id: audit.id,
            action: audit.action,
            teacherId: audit.teacherId ?? null,
            notes: audit.notes ?? null,
            changedById: audit.changedById,
            changedByName: audit.changedBy.name,
            changedAt: audit.changedAt.toISOString(),
          })),
        }
      : {}),
  }
}

export const activityReportInclude = {
  school: { select: { id: true, name: true } },
  submittedBy: { select: { id: true, name: true, category: true } },
  reviewedBy: { select: { id: true, name: true } },
  audits: {
    orderBy: { changedAt: 'asc' },
    include: {
      changedBy: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.ActivityReportInclude

export type ActivityReportWithRelations = Prisma.ActivityReportGetPayload<{
  include: typeof activityReportInclude
}>

export function serializeActivityReport(
  report: ActivityReportWithRelations,
  options: { includeAudits?: boolean } = {},
) {
  return {
    id: report.id,
    schoolId: report.schoolId,
    schoolName: report.school.name,
    title: report.title,
    description: report.description,
    date: formatDateOnly(report.date),
    category: report.category,
    details: report.details ?? null,
    status: toApiActivityReportStatus(report.status),
    submittedBy: report.submittedBy.name,
    submittedById: report.submittedById,
    submittedByRole:
      report.submittedBy.category === 'TEACHER' ? 'teacher' : 'volunteer',
    reviewedBy: report.reviewedBy?.name ?? null,
    reviewedById: report.reviewedById ?? null,
    reviewedAt: report.reviewedAt ? report.reviewedAt.toISOString() : null,
    reviewNotes: report.reviewNotes ?? null,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
    ...(options.includeAudits
      ? {
          audits: report.audits.map((audit) => ({
            id: audit.id,
            action: audit.action,
            previousStatus: audit.previousStatus
              ? toApiActivityReportStatus(audit.previousStatus)
              : null,
            updatedStatus: audit.updatedStatus
              ? toApiActivityReportStatus(audit.updatedStatus)
              : null,
            notes: audit.notes ?? null,
            changedById: audit.changedById,
            changedByName: audit.changedBy.name,
            changedAt: audit.changedAt.toISOString(),
          })),
        }
      : {}),
  }
}

export const staffingSettingsAuditInclude = {
  changedBy: { select: { id: true, name: true } },
} satisfies Prisma.StaffingSettingsAuditEntryInclude

export type StaffingSettingsAuditRecord = Prisma.StaffingSettingsAuditEntryGetPayload<{
  include: typeof staffingSettingsAuditInclude
}>

export function serializeStaffingSettingsAudit(audit: StaffingSettingsAuditRecord) {
  return {
    id: audit.id,
    schoolId: audit.schoolId,
    previousMinimumStaffingHeadcount: audit.previousMinimumStaffingHeadcount,
    updatedMinimumStaffingHeadcount: audit.updatedMinimumStaffingHeadcount,
    notes: audit.notes ?? null,
    changedById: audit.changedById,
    changedByName: audit.changedBy.name,
    changedAt: audit.changedAt.toISOString(),
  }
}

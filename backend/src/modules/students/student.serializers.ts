import type { Prisma, StudentAttendanceStatus } from '@prisma/client'
import { formatDateOnly } from '../../utils/dates.js'
import type { AbsenceAlertResult } from './alert.utils.js'
import {
  toApiAttendanceStatus,
  toApiDropoutReason,
  toApiEnrolmentStatus,
  toApiFollowUpOutcome,
  toApiFollowUpPrompt,
  toApiGender,
  toApiVerificationStatus,
} from './student.constants.js'

export const studentSummarySelect = {
  id: true,
  schoolId: true,
  studentCode: true,
  name: true,
  className: true,
  section: true,
  gender: true,
  dob: true,
  guardianName: true,
  contactNumber: true,
  enrolmentStatus: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.StudentSelect

export type StudentSummaryRecord = Prisma.StudentGetPayload<{
  select: typeof studentSummarySelect
}>

export function serializeStudentSummary(student: StudentSummaryRecord) {
  return {
    id: student.id,
    schoolId: student.schoolId,
    studentId: student.studentCode,
    studentCode: student.studentCode,
    name: student.name,
    class: student.className,
    className: student.className,
    section: student.section,
    gender: toApiGender(student.gender),
    dob: formatDateOnly(student.dob),
    guardianName: student.guardianName,
    contactNumber: student.contactNumber,
    enrolmentStatus: toApiEnrolmentStatus(student.enrolmentStatus),
    createdAt: student.createdAt.toISOString(),
    updatedAt: student.updatedAt.toISOString(),
  }
}

export const attendanceEntryInclude = {
  recordedBy: { select: { id: true, name: true } },
  audits: {
    orderBy: { changedAt: 'asc' },
    include: {
      changedBy: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.StudentAttendanceEntryInclude

export type AttendanceEntryRecord = Prisma.StudentAttendanceEntryGetPayload<{
  include: typeof attendanceEntryInclude
}>

export function serializeAttendanceEntry(entry: AttendanceEntryRecord) {
  const audits = entry.audits.map((audit) => ({
    id: audit.id,
    previousStatus: audit.previousStatus ? toApiAttendanceStatus(audit.previousStatus) : null,
    updatedStatus: toApiAttendanceStatus(audit.updatedStatus),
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
    studentId: entry.studentId,
    date: formatDateOnly(entry.date),
    status: toApiAttendanceStatus(entry.status),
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
    audits,
  }
}

export function summarizeAttendance(
  entries: Array<{ status: StudentAttendanceStatus }>,
) {
  const summary = {
    total: entries.length,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
  }
  for (const entry of entries) {
    if (entry.status === 'PRESENT') summary.present += 1
    else if (entry.status === 'ABSENT') summary.absent += 1
    else if (entry.status === 'LATE') summary.late += 1
    else if (entry.status === 'EXCUSED') summary.excused += 1
  }
  return summary
}

export const dropoutInclude = {
  recordedBy: { select: { id: true, name: true } },
  auditHistory: {
    orderBy: { changedAt: 'asc' },
    include: {
      changedBy: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.DropoutRecordInclude

export type DropoutRecordWithRelations = Prisma.DropoutRecordGetPayload<{
  include: typeof dropoutInclude
}>

export function serializeDropout(dropout: DropoutRecordWithRelations) {
  return {
    id: dropout.id,
    studentId: dropout.studentId,
    dropoutDate: formatDateOnly(dropout.dropoutDate),
    reasonCategory: toApiDropoutReason(dropout.reasonCategory),
    verificationStatus: toApiVerificationStatus(dropout.verificationStatus),
    recordedBy: dropout.recordedBy.name,
    recordedById: dropout.recordedById,
    recordedByName: dropout.recordedBy.name,
    notes: dropout.notes ?? null,
    createdAt: dropout.createdAt.toISOString(),
    auditHistory: dropout.auditHistory.map((audit) => ({
      id: audit.id,
      previousReason: toApiDropoutReason(audit.previousReason),
      updatedReason: toApiDropoutReason(audit.updatedReason),
      previousVerification: toApiVerificationStatus(audit.previousVerification),
      updatedVerification: toApiVerificationStatus(audit.updatedVerification),
      changedBy: audit.changedBy.name,
      changedById: audit.changedById,
      changedAt: audit.changedAt.toISOString(),
      notes: audit.notes ?? null,
    })),
  }
}

export const followUpInclude = {
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.FollowUpRecordInclude

export type FollowUpRecordWithCreator = Prisma.FollowUpRecordGetPayload<{
  include: typeof followUpInclude
}>

export function serializeFollowUp(
  followUp: FollowUpRecordWithCreator,
  student?: StudentSummaryRecord,
) {
  return {
    id: followUp.id,
    studentId: followUp.studentId,
    dropoutRecordId: followUp.dropoutRecordId ?? null,
    promptedBy: followUp.promptedBy ? toApiFollowUpPrompt(followUp.promptedBy) : null,
    date: formatDateOnly(followUp.date),
    responsibleStaff: followUp.responsibleStaff,
    actionTaken: followUp.actionTaken,
    outcome: toApiFollowUpOutcome(followUp.outcome),
    notes: followUp.notes ?? null,
    createdById: followUp.createdById,
    createdByName: followUp.createdBy.name,
    createdAt: followUp.createdAt.toISOString(),
    ...(student ? { student: serializeStudentSummary(student) } : {}),
  }
}

export const reEnrolmentInclude = {
  recordedBy: { select: { id: true, name: true } },
} satisfies Prisma.ReEnrolmentRecordInclude

export type ReEnrolmentRecordWithRecorder = Prisma.ReEnrolmentRecordGetPayload<{
  include: typeof reEnrolmentInclude
}>

export function serializeReEnrolment(record: ReEnrolmentRecordWithRecorder) {
  return {
    id: record.id,
    studentId: record.studentId,
    reEnrolmentDate: formatDateOnly(record.reEnrolmentDate),
    recordedBy: record.recordedBy.name,
    recordedById: record.recordedById,
    recordedByName: record.recordedBy.name,
    notes: record.notes ?? null,
    createdAt: record.createdAt.toISOString(),
  }
}

export const studentDetailInclude = {
  attendanceEntries: {
    orderBy: { date: 'asc' },
    include: attendanceEntryInclude,
  },
  dropouts: {
    orderBy: { dropoutDate: 'asc' },
    include: dropoutInclude,
  },
  followUps: {
    orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    include: followUpInclude,
  },
  reEnrolments: {
    orderBy: { reEnrolmentDate: 'asc' },
    include: reEnrolmentInclude,
  },
} satisfies Prisma.StudentInclude

export type StudentDetailRecord = Prisma.StudentGetPayload<{
  include: typeof studentDetailInclude
}>

export function serializeStudentDetail(
  student: StudentDetailRecord,
  alert: AbsenceAlertResult,
  asOfDate: string,
) {
  const attendanceEntries = student.attendanceEntries.map(serializeAttendanceEntry)
  const dropouts = student.dropouts.map(serializeDropout)
  const followUps = student.followUps.map((followUp) => serializeFollowUp(followUp))
  const reEnrolments = student.reEnrolments.map(serializeReEnrolment)

  const timeline = [
    ...attendanceEntries.map((entry) => ({
      type: 'attendance' as const,
      date: entry.date,
      createdAt: entry.createdAt,
      record: entry,
    })),
    ...dropouts.map((dropout) => ({
      type: 'dropout' as const,
      date: dropout.dropoutDate,
      createdAt: dropout.createdAt,
      record: dropout,
    })),
    ...followUps.map((followUp) => ({
      type: 'followUp' as const,
      date: followUp.date,
      createdAt: followUp.createdAt,
      record: followUp,
    })),
    ...reEnrolments.map((reEnrolment) => ({
      type: 'reEnrolment' as const,
      date: reEnrolment.reEnrolmentDate,
      createdAt: reEnrolment.createdAt,
      record: reEnrolment,
    })),
  ].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date)
    if (byDate !== 0) return byDate
    const byCreatedAt = a.createdAt.localeCompare(b.createdAt)
    if (byCreatedAt !== 0) return byCreatedAt
    return a.type.localeCompare(b.type)
  })

  return {
    ...serializeStudentSummary(student),
    alert: {
      ...alert,
      asOfDate,
    },
    attendanceSummary: summarizeAttendance(student.attendanceEntries),
    attendanceEntries,
    dropouts,
    followUps,
    reEnrolments,
    timeline,
  }
}

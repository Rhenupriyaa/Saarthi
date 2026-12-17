import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { formatDateOnly, parseDateOnly } from '../../utils/dates.js'
import {
  assertAuthorisedSchoolLead,
  assertSchoolQueryMatch,
  isAuthorisedSchoolLead,
} from './teacher.access.js'
import {
  TO_PRISMA_ACTIVITY_STATUS,
  TO_PRISMA_ASSIGNMENT_STATUS,
  toApiAssignmentStatus,
  toApiTeacherAttendanceStatus,
} from './teacher.constants.js'
import type {
  ActivityCalendarQuery,
  AssignTeachersInput,
  CreateExternalDutyInput,
  ListExternalDutiesQuery,
  UpdateAssignmentInput,
  UpdateExternalDutyInput,
} from './teacher.schemas.js'
import {
  externalActivityInclude,
  serializeExternalActivity,
  serializeTeacherAssignment,
} from './teacher.serializers.js'
import { getStaffingWarningDates, loadStaffingContext } from './staffing.utils.js'

function canManageAnnouncement(user: AuthenticatedUser): boolean {
  return isAuthorisedSchoolLead(user) || user.role === 'volunteer'
}

async function findActivityInSchool(
  user: AuthenticatedUser,
  activityId: string,
  db: Prisma.TransactionClient | typeof prisma = prisma,
) {
  return db.externalActivity.findFirst({
    where: { id: activityId, schoolId: user.school.id },
    include: externalActivityInclude,
  })
}

export async function listExternalDuties(
  user: AuthenticatedUser,
  query: ListExternalDutiesQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const isVolunteer = user.role === 'volunteer'

  const where: Prisma.ExternalActivityWhereInput = {
    schoolId: user.school.id,
  }

  if (query.status) {
    if (isVolunteer && query.status === 'cancelled') {
      return {
        activities: [],
        pagination: {
          page: query.page,
          limit: query.limit,
          total: 0,
          totalPages: 1,
        },
      }
    }
    where.status = TO_PRISMA_ACTIVITY_STATUS[query.status]
  } else if (isVolunteer) {
    where.status = { not: 'CANCELLED' }
  }

  if (query.from) {
    where.endDate = { gte: parseDateOnly(query.from) }
  }
  if (query.to) {
    where.startDate = { lte: parseDateOnly(query.to) }
  }

  if (query.search) {
    const search = query.search
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { organisingInstitution: { contains: search, mode: 'insensitive' } },
      { purpose: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } },
    ]
  }

  if (query.teacherId) {
    const teacher = await prisma.teacherProfile.findFirst({
      where: {
        schoolId: user.school.id,
        OR: [{ id: query.teacherId }, { teacherCode: query.teacherId }],
      },
      select: { id: true },
    })
    if (!teacher) {
      return {
        activities: [],
        pagination: {
          page: query.page,
          limit: query.limit,
          total: 0,
          totalPages: 1,
        },
      }
    }
    where.assignments = { some: { teacherId: teacher.id } }
  }

  const [total, activities] = await Promise.all([
    prisma.externalActivity.count({ where }),
    prisma.externalActivity.findMany({
      where,
      include: externalActivityInclude,
      orderBy: [{ startDate: 'asc' }, { submittedAt: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ])

  const includeAudits = isAuthorisedSchoolLead(user)
  return {
    activities: activities.map((activity) =>
      serializeExternalActivity(activity, { includeAudits }),
    ),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  }
}

export async function getExternalDuty(
  user: AuthenticatedUser,
  activityId: string,
) {
  const activity = await findActivityInSchool(user, activityId)
  if (!activity) {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }
  if (user.role === 'volunteer' && activity.status === 'CANCELLED') {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }
  return serializeExternalActivity(activity, {
    includeAudits: isAuthorisedSchoolLead(user),
  })
}

export async function createExternalDuty(
  user: AuthenticatedUser,
  input: CreateExternalDutyInput,
) {
  if (!canManageAnnouncement(user)) {
    throw new AppError(
      'Only Educational Volunteers or Authorised School Leads may submit external duty announcements',
      403,
      'FORBIDDEN',
    )
  }
  assertSchoolQueryMatch(user, input.schoolId)

  const activity = await prisma.$transaction(async (tx) => {
    const created = await tx.externalActivity.create({
      data: {
        schoolId: user.school.id,
        title: input.title,
        organisingInstitution: input.organisingInstitution,
        purpose: input.purpose,
        location: input.location,
        startDate: parseDateOnly(input.startDate),
        endDate: parseDateOnly(input.endDate),
        status: 'SUBMITTED',
        submittedById: user.id,
      },
    })

    await tx.externalDutyAuditEntry.create({
      data: {
        activityId: created.id,
        action: 'SUBMITTED',
        changedById: user.id,
        notes: 'External duty announcement submitted without automatic teacher assignments',
      },
    })

    return tx.externalActivity.findUniqueOrThrow({
      where: { id: created.id },
      include: externalActivityInclude,
    })
  })

  return serializeExternalActivity(activity, {
    includeAudits: isAuthorisedSchoolLead(user),
  })
}

export async function updateExternalDuty(
  user: AuthenticatedUser,
  activityId: string,
  input: UpdateExternalDutyInput,
) {
  const existing = await findActivityInSchool(user, activityId)
  if (!existing) {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }

  const isLead = isAuthorisedSchoolLead(user)
  if (!isLead) {
    if (
      user.role !== 'volunteer' ||
      existing.submittedById !== user.id ||
      existing.status !== 'SUBMITTED'
    ) {
      throw new AppError(
        'Only the submitting volunteer (while still submitted) or an Authorised School Lead may update this announcement',
        403,
        'FORBIDDEN',
      )
    }
  }

  if (existing.status === 'CANCELLED') {
    throw new AppError('Cancelled activities cannot be updated', 409, 'ACTIVITY_CANCELLED')
  }

  const nextStartDate = input.startDate ?? formatDateOnly(existing.startDate)
  const nextEndDate = input.endDate ?? formatDateOnly(existing.endDate)
  if (nextStartDate > nextEndDate) {
    throw new AppError(
      'End date must be on or after start date',
      400,
      'INVALID_DATE_RANGE',
    )
  }
  const durationDays =
    Math.floor(
      (parseDateOnly(nextEndDate).getTime() - parseDateOnly(nextStartDate).getTime()) /
        86_400_000,
    ) + 1
  if (durationDays > 180) {
    throw new AppError(
      'External duty period cannot exceed 180 days',
      400,
      'INVALID_DATE_RANGE',
    )
  }

  const changedFields = Object.keys(input)

  const activity = await prisma.$transaction(async (tx) => {
    await tx.externalActivity.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.organisingInstitution !== undefined
          ? { organisingInstitution: input.organisingInstitution }
          : {}),
        ...(input.purpose !== undefined ? { purpose: input.purpose } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.startDate !== undefined
          ? { startDate: parseDateOnly(input.startDate) }
          : {}),
        ...(input.endDate !== undefined
          ? { endDate: parseDateOnly(input.endDate) }
          : {}),
      },
    })

    await tx.externalDutyAuditEntry.create({
      data: {
        activityId: existing.id,
        action: 'UPDATED',
        changedById: user.id,
        notes:
          changedFields.length > 0
            ? `Updated fields: ${changedFields.join(', ')}`
            : 'Announcement updated',
      },
    })

    return tx.externalActivity.findUniqueOrThrow({
      where: { id: existing.id },
      include: externalActivityInclude,
    })
  })

  return serializeExternalActivity(activity, {
    includeAudits: isAuthorisedSchoolLead(user),
  })
}

export async function publishExternalDuty(user: AuthenticatedUser, activityId: string) {
  assertAuthorisedSchoolLead(user)
  const existing = await findActivityInSchool(user, activityId)
  if (!existing) {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }
  if (existing.status === 'CANCELLED') {
    throw new AppError('Cancelled activities cannot be published', 409, 'ACTIVITY_CANCELLED')
  }
  if (existing.status === 'CONFIRMED') {
    throw new AppError(
      'External activity is already confirmed/published',
      409,
      'ACTIVITY_ALREADY_CONFIRMED',
    )
  }

  const activity = await prisma.$transaction(async (tx) => {
    await tx.externalActivity.update({
      where: { id: existing.id },
      data: { status: 'CONFIRMED' },
    })
    await tx.externalDutyAuditEntry.create({
      data: {
        activityId: existing.id,
        action: 'PUBLISHED',
        changedById: user.id,
        notes: 'External duty announcement published by Authorised School Lead',
      },
    })
    return tx.externalActivity.findUniqueOrThrow({
      where: { id: existing.id },
      include: externalActivityInclude,
    })
  })

  return serializeExternalActivity(activity, { includeAudits: true })
}

export async function cancelExternalDuty(user: AuthenticatedUser, activityId: string) {
  assertAuthorisedSchoolLead(user)
  const existing = await findActivityInSchool(user, activityId)
  if (!existing) {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }
  if (existing.status === 'CANCELLED') {
    throw new AppError('External activity is already cancelled', 409, 'ACTIVITY_ALREADY_CANCELLED')
  }

  const activeAssignments = existing.assignments.filter(
    (assignment) => assignment.status !== 'CANCELLED',
  )

  const activity = await prisma.$transaction(async (tx) => {
    await tx.externalActivity.update({
      where: { id: existing.id },
      data: { status: 'CANCELLED' },
    })
    await tx.teacherAssignment.updateMany({
      where: {
        activityId: existing.id,
        status: { not: 'CANCELLED' },
      },
      data: { status: 'CANCELLED' },
    })
    await tx.externalDutyAuditEntry.create({
      data: {
        activityId: existing.id,
        action: 'CANCELLED',
        changedById: user.id,
        notes: `External activity cancelled; ${activeAssignments.length} assignment(s) cancelled`,
      },
    })
    for (const assignment of activeAssignments) {
      await tx.externalDutyAuditEntry.create({
        data: {
          activityId: existing.id,
          action: 'ASSIGNMENT_CANCELLED',
          changedById: user.id,
          teacherId: assignment.teacherId,
          notes: 'Assignment cancelled because the activity was cancelled',
        },
      })
    }
    return tx.externalActivity.findUniqueOrThrow({
      where: { id: existing.id },
      include: externalActivityInclude,
    })
  })

  return serializeExternalActivity(activity, { includeAudits: true })
}

interface ConflictDetail {
  teacherId: string
  teacherCode: string
  teacherName: string
  reasons: string[]
  overlappingActivities?: Array<{
    activityId: string
    title: string
    startDate: string
    endDate: string
  }>
  leaveRecords?: Array<{
    leaveId: string
    leaveType: string
    startDate: string
    endDate: string
  }>
  attendance?: Array<{
    date: string
    status: string
  }>
}

export async function assignTeachersToActivity(
  user: AuthenticatedUser,
  activityId: string,
  input: AssignTeachersInput,
) {
  assertAuthorisedSchoolLead(user)
  const activity = await findActivityInSchool(user, activityId)
  if (!activity) {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }
  if (activity.status === 'CANCELLED') {
    throw new AppError(
      'Cannot assign teachers to a cancelled activity',
      409,
      'ACTIVITY_CANCELLED',
    )
  }

  const teacherRefs = input.teacherIds
  const matchedTeachers = await prisma.teacherProfile.findMany({
    where: {
      schoolId: user.school.id,
      OR: [{ id: { in: teacherRefs } }, { teacherCode: { in: teacherRefs } }],
    },
    include: {
      user: { select: { id: true, name: true, isActive: true } },
    },
  })

  const missingRefs = teacherRefs.filter(
    (ref) =>
      !matchedTeachers.some(
        (teacher) => teacher.id === ref || teacher.teacherCode === ref,
      ),
  )
  if (missingRefs.length > 0) {
    throw new AppError(
      'One or more teachers were not found in your school',
      404,
      'TEACHER_NOT_FOUND',
      { teacherIds: missingRefs },
    )
  }

  const inactiveTeacher = matchedTeachers.find((teacher) => !teacher.user.isActive)
  if (inactiveTeacher) {
    throw new AppError(
      `Teacher ${inactiveTeacher.user.name} is inactive and cannot be assigned`,
      400,
      'TEACHER_INACTIVE',
      { teacherId: inactiveTeacher.id },
    )
  }

  const selectedTeachers = Array.from(
    new Map(matchedTeachers.map((teacher) => [teacher.id, teacher])).values(),
  )
  const selectedTeacherIds = selectedTeachers.map((teacher) => teacher.id)

  const existingActiveAssignments = activity.assignments.filter(
    (assignment) =>
      selectedTeacherIds.includes(assignment.teacherId) &&
      assignment.status !== 'CANCELLED',
  )
  if (existingActiveAssignments.length > 0) {
    throw new AppError(
      'One or more selected teachers are already actively assigned to this activity',
      409,
      'ASSIGNMENT_EXISTS',
      { teacherIds: existingActiveAssignments.map((assignment) => assignment.teacherId) },
    )
  }

  const startDate = formatDateOnly(activity.startDate)
  const endDate = formatDateOnly(activity.endDate)

  // ── Conflict detection (FR-106) ─────────────────────────────────────────
  const [overlappingAssignments, overlappingLeaves, overlappingAttendance] =
    await Promise.all([
      prisma.teacherAssignment.findMany({
        where: {
          schoolId: user.school.id,
          teacherId: { in: selectedTeacherIds },
          status: { in: ['CONFIRMED', 'COMPLETED'] },
          activityId: { not: activity.id },
          activity: {
            schoolId: user.school.id,
            status: 'CONFIRMED',
            startDate: { lte: activity.endDate },
            endDate: { gte: activity.startDate },
          },
        },
        include: {
          activity: {
            select: { id: true, title: true, startDate: true, endDate: true },
          },
        },
      }),
      prisma.leaveRecord.findMany({
        where: {
          schoolId: user.school.id,
          teacherId: { in: selectedTeacherIds },
          startDate: { lte: activity.endDate },
          endDate: { gte: activity.startDate },
        },
      }),
      prisma.teacherAttendanceEntry.findMany({
        where: {
          schoolId: user.school.id,
          teacherId: { in: selectedTeacherIds },
          date: { gte: activity.startDate, lte: activity.endDate },
          status: { in: ['EXTERNAL_DUTY', 'ON_LEAVE', 'ABSENT'] },
        },
      }),
    ])

  const conflicts: ConflictDetail[] = []
  for (const teacher of selectedTeachers) {
    const reasons: string[] = []
    const assignmentConflicts = overlappingAssignments
      .filter((assignment) => assignment.teacherId === teacher.id)
      .map((assignment) => ({
        activityId: assignment.activity.id,
        title: assignment.activity.title,
        startDate: formatDateOnly(assignment.activity.startDate),
        endDate: formatDateOnly(assignment.activity.endDate),
      }))
    if (assignmentConflicts.length > 0) {
      reasons.push('overlapping-confirmed-activity')
    }

    const leaveConflicts = overlappingLeaves
      .filter((leave) => leave.teacherId === teacher.id)
      .map((leave) => ({
        leaveId: leave.id,
        leaveType: leave.leaveType.toLowerCase(),
        startDate: formatDateOnly(leave.startDate),
        endDate: formatDateOnly(leave.endDate),
      }))
    if (leaveConflicts.length > 0) {
      reasons.push('teacher-on-leave')
    }

    const attendanceConflicts = overlappingAttendance
      .filter((entry) => entry.teacherId === teacher.id)
      .map((entry) => ({
        date: formatDateOnly(entry.date),
        status: toApiTeacherAttendanceStatus(entry.status),
      }))
    if (attendanceConflicts.length > 0) {
      reasons.push('teacher-unavailable-attendance')
    }

    if (reasons.length > 0) {
      conflicts.push({
        teacherId: teacher.id,
        teacherCode: teacher.teacherCode,
        teacherName: teacher.user.name,
        reasons,
        ...(assignmentConflicts.length > 0
          ? { overlappingActivities: assignmentConflicts }
          : {}),
        ...(leaveConflicts.length > 0 ? { leaveRecords: leaveConflicts } : {}),
        ...(attendanceConflicts.length > 0
          ? { attendance: attendanceConflicts }
          : {}),
      })
    }
  }

  const hasConflict = conflicts.length > 0
  if (hasConflict && !input.conflictOverrideReason) {
    throw new AppError(
      'Teacher scheduling conflict detected: one or more selected teachers have an overlapping confirmed activity, leave, or attendance conflict. A conflict override reason is required.',
      409,
      'ASSIGNMENT_CONFLICT',
      { conflicts },
    )
  }

  // ── Staffing threshold check (FR-101, FR-102, FR-104) ───────────────────
  const staffingContext = await loadStaffingContext(
    user.school.id,
    startDate,
    endDate,
  )
  const staffingWarnings = getStaffingWarningDates(
    staffingContext,
    startDate,
    endDate,
    {
      startDate,
      endDate,
      teacherIds: selectedTeacherIds,
    },
  )
  const hasStaffingWarning = staffingWarnings.length > 0
  if (hasStaffingWarning && !input.staffingOverrideReason) {
    const first = staffingWarnings[0]
    throw new AppError(
      `Staffing threshold warning: confirming this assignment drops on-site teacher headcount below the minimum of ${staffingContext.minimumStaffingHeadcount} on ${first.date} (projected ${first.presentOnSite}). A staffing override reason is required.`,
      409,
      'STAFFING_WARNING_REQUIRED',
      {
        minimumStaffingHeadcount: staffingContext.minimumStaffingHeadcount,
        staffingWarnings,
      },
    )
  }

  const staffingOverrideApplied = hasStaffingWarning && Boolean(input.staffingOverrideReason)
  const conflictOverrideApplied = hasConflict && Boolean(input.conflictOverrideReason)

  const serialized = await prisma.$transaction(async (tx) => {
    const current = await tx.externalActivity.findUniqueOrThrow({
      where: { id: activity.id },
      select: { status: true },
    })

    for (const teacher of selectedTeachers) {
      const existing = activity.assignments.find(
        (assignment) => assignment.teacherId === teacher.id,
      )
      const assignmentData = {
        confirmedById: user.id,
        confirmedAt: new Date(),
        status: 'CONFIRMED' as const,
        completedAt: null,
        completedById: null,
        completionNotes: null,
        hasStaffingWarningOverride: staffingOverrideApplied,
        staffingOverrideReason: staffingOverrideApplied
          ? input.staffingOverrideReason ?? null
          : null,
        hasConflictOverride: conflictOverrideApplied,
        conflictOverrideReason: conflictOverrideApplied
          ? input.conflictOverrideReason ?? null
          : null,
      }

      if (existing) {
        await tx.teacherAssignment.update({
          where: { id: existing.id },
          data: assignmentData,
        })
      } else {
        await tx.teacherAssignment.create({
          data: {
            schoolId: user.school.id,
            activityId: activity.id,
            teacherId: teacher.id,
            ...assignmentData,
          },
        })
      }

      const overrideNotes: string[] = []
      if (staffingOverrideApplied) {
        overrideNotes.push(`Staffing override: ${input.staffingOverrideReason}`)
      }
      if (conflictOverrideApplied) {
        overrideNotes.push(`Conflict override: ${input.conflictOverrideReason}`)
      }
      await tx.externalDutyAuditEntry.create({
        data: {
          activityId: activity.id,
          action: 'ASSIGNMENT_CONFIRMED',
          changedById: user.id,
          teacherId: teacher.id,
          notes:
            overrideNotes.length > 0
              ? overrideNotes.join(' | ')
              : `Teacher assigned to external activity${activity.status === 'SUBMITTED' ? '; activity confirmed' : ''}`,
        },
      })
    }

    if (current.status === 'SUBMITTED') {
      await tx.externalActivity.update({
        where: { id: activity.id },
        data: { status: 'CONFIRMED' },
      })
      await tx.externalDutyAuditEntry.create({
        data: {
          activityId: activity.id,
          action: 'STATUS_CONFIRMED',
          changedById: user.id,
          notes: 'Activity status changed from submitted to confirmed upon teacher assignment',
        },
      })
    }

    const updated = await tx.externalActivity.findUniqueOrThrow({
      where: { id: activity.id },
      include: externalActivityInclude,
    })
    return serializeExternalActivity(updated, { includeAudits: true })
  })

  return {
    activity: serialized,
    warnings: {
      staffingWarningTriggered: hasStaffingWarning,
      staffingOverrideApplied,
      conflictOverrideApplied,
      staffingWarnings,
      conflicts,
    },
  }
}

export async function updateAssignment(
  user: AuthenticatedUser,
  activityId: string,
  assignmentId: string,
  input: UpdateAssignmentInput,
) {
  const activity = await findActivityInSchool(user, activityId)
  if (!activity) {
    throw new AppError('External activity not found', 404, 'NOT_FOUND')
  }
  const assignment = activity.assignments.find((item) => item.id === assignmentId)
  if (!assignment) {
    throw new AppError('Teacher assignment not found', 404, 'NOT_FOUND')
  }

  const isLead = isAuthorisedSchoolLead(user)
  const isAssignedTeacher =
    user.role === 'teacher' && user.teacherProfile?.id === assignment.teacherId

  if (!isLead && !isAssignedTeacher) {
    throw new AppError(
      'You do not have permission to update this assignment',
      403,
      'FORBIDDEN',
    )
  }

  if (activity.status === 'CANCELLED') {
    throw new AppError(
      'Assignments for a cancelled activity cannot be modified',
      409,
      'ACTIVITY_CANCELLED',
    )
  }

  const requestedStatus = input.status
    ? TO_PRISMA_ASSIGNMENT_STATUS[input.status]
    : assignment.status

  if (!isLead) {
    if (requestedStatus !== assignment.status && requestedStatus !== 'COMPLETED') {
      throw new AppError(
        'Assigned teachers may only mark their own assignment as completed',
        403,
        'FORBIDDEN',
      )
    }
    if (assignment.status === 'CANCELLED') {
      throw new AppError(
        'Only an Authorised School Lead may change a cancelled assignment',
        403,
        'FORBIDDEN',
      )
    }
  }

  if (assignment.status === 'CANCELLED') {
    throw new AppError(
      'Cancelled assignments cannot be modified',
      409,
      'ASSIGNMENT_CANCELLED',
    )
  }
  if (assignment.status === 'COMPLETED' && requestedStatus !== 'COMPLETED') {
    throw new AppError(
      'Completed assignments cannot be reopened',
      409,
      'INVALID_ASSIGNMENT_TRANSITION',
    )
  }
  if (assignment.status === 'CONFIRMED' && requestedStatus === 'CONFIRMED') {
    if (input.completionNotes !== undefined) {
      throw new AppError(
        'completionNotes may only be recorded when marking an assignment completed',
        400,
        'COMPLETION_STATUS_REQUIRED',
      )
    }
    throw new AppError(
      'Assignment is already confirmed; no status change requested',
      409,
      'ASSIGNMENT_UNCHANGED',
    )
  }

  const updatedAssignment = await prisma.$transaction(async (tx) => {
    await tx.teacherAssignment.update({
      where: { id: assignment.id },
      data: {
        status: requestedStatus,
        ...(requestedStatus === 'COMPLETED'
          ? {
              completedAt: assignment.completedAt ?? new Date(),
              completedById: assignment.completedById ?? user.id,
              completionNotes:
                input.completionNotes !== undefined
                  ? input.completionNotes
                  : assignment.completionNotes,
            }
          : requestedStatus === 'CANCELLED'
            ? { completionNotes: input.completionNotes ?? assignment.completionNotes }
            : {}),
      },
    })

    const action =
      requestedStatus === 'COMPLETED'
        ? 'ASSIGNMENT_COMPLETED'
        : requestedStatus === 'CANCELLED'
          ? 'ASSIGNMENT_CANCELLED'
          : 'ASSIGNMENT_UPDATED'

    await tx.externalDutyAuditEntry.create({
      data: {
        activityId: activity.id,
        action,
        changedById: user.id,
        teacherId: assignment.teacherId,
        notes:
          input.completionNotes ??
          `Assignment status changed from ${toApiAssignmentStatus(assignment.status)} to ${toApiAssignmentStatus(requestedStatus)}`,
      },
    })

    const refreshed = await tx.externalActivity.findUniqueOrThrow({
      where: { id: activity.id },
      include: externalActivityInclude,
    })
    const found = refreshed.assignments.find((item) => item.id === assignment.id)
    if (!found) {
      throw new AppError('Teacher assignment not found', 404, 'NOT_FOUND')
    }
    return serializeTeacherAssignment(found)
  })

  return updatedAssignment
}

export async function getExternalDutyCalendar(
  user: AuthenticatedUser,
  query: ActivityCalendarQuery,
) {
  const isVolunteer = user.role === 'volunteer'
  const where: Prisma.ExternalActivityWhereInput = {
    schoolId: user.school.id,
  }

  if (query.status) {
    if (isVolunteer && query.status === 'cancelled') {
      return { from: query.from ?? null, to: query.to ?? null, activities: [] }
    }
    where.status = TO_PRISMA_ACTIVITY_STATUS[query.status]
  } else if (isVolunteer) {
    where.status = { not: 'CANCELLED' }
  }

  if (query.from) {
    where.endDate = { gte: parseDateOnly(query.from) }
  }
  if (query.to) {
    where.startDate = { lte: parseDateOnly(query.to) }
  }

  const activities = await prisma.externalActivity.findMany({
    where,
    include: externalActivityInclude,
    orderBy: [{ startDate: 'asc' }, { endDate: 'asc' }],
  })

  return {
    from: query.from ?? null,
    to: query.to ?? null,
    activities: activities.map((activity) =>
      serializeExternalActivity(activity, { includeAudits: false }),
    ),
  }
}



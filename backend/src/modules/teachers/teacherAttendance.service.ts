import type { Prisma, TeacherAttendanceStatus } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import {
  formatDateOnly,
  getLocalTodayDateOnly,
  parseDateOnly,
} from '../../utils/dates.js'
import { hasPrismaErrorCode } from '../../utils/prismaErrors.js'
import {
  assertAuthorisedSchoolLead,
  assertCanAccessTeacherRecord,
  assertSchoolQueryMatch,
  assertTeacherRole,
  requireTeacherInSchool,
} from './teacher.access.js'
import {
  TO_PRISMA_TEACHER_ATTENDANCE,
  toApiLeaveType,
  toApiTeacherAttendanceStatus,
} from './teacher.constants.js'
import type {
  RecordTeacherAttendanceInput,
  SchoolTeacherAttendanceQuery,
  SchoolAvailabilityQuery,
  TeacherAttendanceHistoryQuery,
  TeacherAvailabilityQuery,
  UpdateTeacherAttendanceInput,
} from './teacher.schemas.js'
import {
  serializeLeave,
  serializeTeacherAttendance,
  teacherAttendanceInclude,
} from './teacher.serializers.js'
import {
  getTeacherStatusFromContext,
  loadStaffingContext,
} from './staffing.utils.js'

async function assertNoLeaveConflict(
  teacherId: string,
  dateOnly: string,
  nextStatus: TeacherAttendanceStatus,
  db: Prisma.TransactionClient | typeof prisma = prisma,
) {
  if (nextStatus === 'ON_LEAVE') return
  const dateValue = parseDateOnly(dateOnly)
  const leave = await db.leaveRecord.findFirst({
    where: {
      teacherId,
      startDate: { lte: dateValue },
      endDate: { gte: dateValue },
    },
    select: { id: true, leaveType: true, startDate: true, endDate: true },
  })
  if (leave) {
    throw new AppError(
      `Teacher has an approved leave record (${formatDateOnly(leave.startDate)} to ${formatDateOnly(leave.endDate)}) covering this date`,
      409,
      'LEAVE_CONFLICT',
      {
        leaveId: leave.id,
        leaveType: toApiLeaveType(leave.leaveType),
        startDate: formatDateOnly(leave.startDate),
        endDate: formatDateOnly(leave.endDate),
      },
    )
  }
}

export async function recordTeacherAttendance(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  input: RecordTeacherAttendanceInput,
) {
  assertTeacherRole(user)
  const teacher = await requireTeacherInSchool(user, teacherIdOrCode)
  const today = getLocalTodayDateOnly()
  if (input.date > today) {
    throw new AppError('Attendance cannot be recorded for a future date', 400, 'INVALID_DATE')
  }

  assertCanAccessTeacherRecord(user, teacher, {
    write: true,
    date: input.date,
    today,
  })

  const dateValue = parseDateOnly(input.date)
  const prismaStatus = TO_PRISMA_TEACHER_ATTENDANCE[input.status]

  await assertNoLeaveConflict(teacher.id, input.date, prismaStatus)

  try {
    const entry = await prisma.$transaction(async (tx) => {
      const existing = await tx.teacherAttendanceEntry.findUnique({
        where: {
          teacherId_date: {
            teacherId: teacher.id,
            date: dateValue,
          },
        },
      })
      if (existing) {
        throw new AppError(
          'Attendance has already been recorded for this teacher and date',
          409,
          'ATTENDANCE_EXISTS',
        )
      }

      await assertNoLeaveConflict(teacher.id, input.date, prismaStatus, tx)

      const created = await tx.teacherAttendanceEntry.create({
        data: {
          schoolId: user.school.id,
          teacherId: teacher.id,
          date: dateValue,
          status: prismaStatus,
          recordedById: user.id,
        },
      })

      await tx.teacherAttendanceAuditEntry.create({
        data: {
          attendanceEntryId: created.id,
          previousStatus: null,
          updatedStatus: prismaStatus,
          changedById: user.id,
          isSameDayEdit: false,
          isLeadApproved: false,
          notes: input.notes ?? 'Initial attendance record',
        },
      })

      return tx.teacherAttendanceEntry.findUniqueOrThrow({
        where: { id: created.id },
        include: teacherAttendanceInclude,
      })
    })

    return serializeTeacherAttendance(entry)
  } catch (err) {
    if (hasPrismaErrorCode(err, 'P2002')) {
      throw new AppError(
        'Attendance has already been recorded for this teacher and date',
        409,
        'ATTENDANCE_EXISTS',
      )
    }
    throw err
  }
}

export async function updateTeacherAttendance(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  dateOnly: string,
  input: UpdateTeacherAttendanceInput,
) {
  assertTeacherRole(user)
  const teacher = await requireTeacherInSchool(user, teacherIdOrCode)
  const today = getLocalTodayDateOnly()
  if (dateOnly > today) {
    throw new AppError('Attendance cannot be recorded for a future date', 400, 'INVALID_DATE')
  }

  assertCanAccessTeacherRecord(user, teacher, {
    write: true,
    date: dateOnly,
    today,
  })

  const dateValue = parseDateOnly(dateOnly)
  const existing = await prisma.teacherAttendanceEntry.findUnique({
    where: {
      teacherId_date: {
        teacherId: teacher.id,
        date: dateValue,
      },
    },
  })
  if (!existing || existing.schoolId !== user.school.id) {
    throw new AppError('Attendance entry not found', 404, 'NOT_FOUND')
  }

  const nextStatus = TO_PRISMA_TEACHER_ATTENDANCE[input.status]
  await assertNoLeaveConflict(teacher.id, dateOnly, nextStatus)

  const isSameDay = dateOnly === today
  const isLead = user.role === 'teacher' && user.isAuthorisedSchoolLead

  const entry = await prisma.$transaction(async (tx) => {
    await tx.teacherAttendanceEntry.update({
      where: { id: existing.id },
      data: { status: nextStatus },
    })

    await tx.teacherAttendanceAuditEntry.create({
      data: {
        attendanceEntryId: existing.id,
        previousStatus: existing.status,
        updatedStatus: nextStatus,
        changedById: user.id,
        isSameDayEdit: isSameDay,
        isLeadApproved: isLead && !isSameDay,
        notes: input.notes ?? null,
      },
    })

    return tx.teacherAttendanceEntry.findUniqueOrThrow({
      where: { id: existing.id },
      include: teacherAttendanceInclude,
    })
  })

  return serializeTeacherAttendance(entry)
}

export async function getTeacherAttendanceHistory(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  query: TeacherAttendanceHistoryQuery,
) {
  assertTeacherRole(user)
  const teacher = await requireTeacherInSchool(user, teacherIdOrCode)
  assertCanAccessTeacherRecord(user, teacher)

  const dateFilter: Prisma.DateTimeFilter = {}
  if (query.from) dateFilter.gte = parseDateOnly(query.from)
  if (query.to) dateFilter.lte = parseDateOnly(query.to)

  const where: Prisma.TeacherAttendanceEntryWhereInput = {
    schoolId: user.school.id,
    teacherId: teacher.id,
  }
  if (query.from || query.to) where.date = dateFilter
  if (query.status) where.status = TO_PRISMA_TEACHER_ATTENDANCE[query.status]

  const entries = await prisma.teacherAttendanceEntry.findMany({
    where,
    include: teacherAttendanceInclude,
    orderBy: { date: 'asc' },
  })

  const summary = {
    total: entries.length,
    present: 0,
    externalDuty: 0,
    onLeave: 0,
    absent: 0,
    other: 0,
  }
  for (const entry of entries) {
    if (entry.status === 'PRESENT') summary.present += 1
    else if (entry.status === 'EXTERNAL_DUTY') summary.externalDuty += 1
    else if (entry.status === 'ON_LEAVE') summary.onLeave += 1
    else if (entry.status === 'ABSENT') summary.absent += 1
    else if (entry.status === 'OTHER') summary.other += 1
  }

  return {
    teacherId: teacher.id,
    teacherCode: teacher.teacherCode,
    teacherName: teacher.user.name,
    from: query.from ?? null,
    to: query.to ?? null,
    summary,
    entries: entries.map(serializeTeacherAttendance),
  }
}

export async function getSchoolTeacherAttendance(
  user: AuthenticatedUser,
  query: SchoolTeacherAttendanceQuery,
) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, query.schoolId)

  const dateValue = parseDateOnly(query.date)
  const teachers = await prisma.teacherProfile.findMany({
    where: {
      schoolId: user.school.id,
      user: { isActive: true },
    },
    select: {
      id: true,
      teacherCode: true,
      subjects: true,
      assignedClasses: true,
      user: { select: { name: true } },
    },
  })
  teachers.sort((a, b) => a.user.name.localeCompare(b.user.name))

  const entries = await prisma.teacherAttendanceEntry.findMany({
    where: { schoolId: user.school.id, date: dateValue },
    include: teacherAttendanceInclude,
  })
  const entryByTeacher = new Map(entries.map((entry) => [entry.teacherId, entry]))

  const summary = {
    totalTeachers: teachers.length,
    recorded: entries.length,
    unrecorded: Math.max(0, teachers.length - entries.length),
    present: 0,
    externalDuty: 0,
    onLeave: 0,
    absent: 0,
    other: 0,
  }
  for (const entry of entries) {
    if (entry.status === 'PRESENT') summary.present += 1
    else if (entry.status === 'EXTERNAL_DUTY') summary.externalDuty += 1
    else if (entry.status === 'ON_LEAVE') summary.onLeave += 1
    else if (entry.status === 'ABSENT') summary.absent += 1
    else if (entry.status === 'OTHER') summary.other += 1
  }

  return {
    date: query.date,
    schoolId: user.school.id,
    teachers: teachers.map((teacher) => {
      const entry = entryByTeacher.get(teacher.id)
      return {
        id: teacher.id,
        teacherId: teacher.teacherCode,
        teacherCode: teacher.teacherCode,
        name: teacher.user.name,
        subjects: teacher.subjects,
        assignedClasses: teacher.assignedClasses,
        status: entry ? toApiTeacherAttendanceStatus(entry.status) : null,
        attendanceId: entry?.id ?? null,
      }
    }),
    entries: entries.map(serializeTeacherAttendance),
    summary,
  }
}

export async function getTeacherAvailability(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  query: TeacherAvailabilityQuery,
) {
  assertTeacherRole(user)
  const teacher = await requireTeacherInSchool(user, teacherIdOrCode)
  assertCanAccessTeacherRecord(user, teacher)

  const dateValue = parseDateOnly(query.date)
  const [attendance, leaves, assignments] = await Promise.all([
    prisma.teacherAttendanceEntry.findUnique({
      where: { teacherId_date: { teacherId: teacher.id, date: dateValue } },
    }),
    prisma.leaveRecord.findMany({
      where: {
        schoolId: user.school.id,
        teacherId: teacher.id,
        startDate: { lte: dateValue },
        endDate: { gte: dateValue },
      },
      orderBy: { startDate: 'asc' },
    }),
    prisma.teacherAssignment.findMany({
      where: {
        schoolId: user.school.id,
        teacherId: teacher.id,
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        activity: {
          schoolId: user.school.id,
          status: 'CONFIRMED',
          startDate: { lte: dateValue },
          endDate: { gte: dateValue },
        },
      },
      include: {
        activity: {
          select: {
            id: true,
            title: true,
            startDate: true,
            endDate: true,
            status: true,
            location: true,
          },
        },
      },
    }),
  ])

  const attendanceStatus = attendance
    ? toApiTeacherAttendanceStatus(attendance.status)
    : null
  const onExternalDuty =
    attendance?.status === 'EXTERNAL_DUTY' || assignments.length > 0
  const onLeave =
    leaves.length > 0 || attendance?.status === 'ON_LEAVE'
  const isAbsent = attendance?.status === 'ABSENT'
  const isOther = attendance?.status === 'OTHER'

  let status = 'present'
  if (onExternalDuty) status = 'external-duty'
  else if (onLeave) status = 'on-leave'
  else if (isAbsent) status = 'absent'
  else if (isOther) status = 'other'

  return {
    teacherId: teacher.id,
    teacherCode: teacher.teacherCode,
    teacherName: teacher.user.name,
    date: query.date,
    status,
    isAvailableForExternalDuty: status === 'present',
    onLeave,
    onExternalDuty,
    isAbsent,
    hasAttendanceRecord: Boolean(attendance),
    attendanceStatus,
    leaveRecords: leaves.map((leave) => ({
      id: leave.id,
      startDate: formatDateOnly(leave.startDate),
      endDate: formatDateOnly(leave.endDate),
      leaveType: toApiLeaveType(leave.leaveType),
      reason: leave.reason ?? null,
    })),
    activities: assignments.map((assignment) => ({
      id: assignment.activity.id,
      title: assignment.activity.title,
      startDate: formatDateOnly(assignment.activity.startDate),
      endDate: formatDateOnly(assignment.activity.endDate),
      status: assignment.activity.status.toLowerCase(),
      location: assignment.activity.location,
      assignmentId: assignment.id,
      assignmentStatus: assignment.status.toLowerCase(),
    })),
  }
}

export async function getSchoolAvailability(
  user: AuthenticatedUser,
  query: SchoolAvailabilityQuery,
) {
  assertAuthorisedSchoolLead(user)
  assertSchoolQueryMatch(user, query.schoolId)

  const context = await loadStaffingContext(user.school.id, query.date, query.date)
  const teachers = await prisma.teacherProfile.findMany({
    where: {
      schoolId: user.school.id,
      user: { isActive: true },
    },
    select: {
      id: true,
      teacherCode: true,
      subjects: true,
      assignedClasses: true,
      user: { select: { name: true } },
    },
  })
  teachers.sort((a, b) => a.user.name.localeCompare(b.user.name))

  const summary = {
    total: teachers.length,
    present: 0,
    externalDuty: 0,
    onLeave: 0,
    absent: 0,
    other: 0,
    availableForExternalDuty: 0,
  }

  const serializedTeachers = teachers.map((teacher) => {
    const status = getTeacherStatusFromContext(context, teacher.id, query.date)
    if (status === 'present') summary.present += 1
    else if (status === 'external-duty') summary.externalDuty += 1
    else if (status === 'on-leave') summary.onLeave += 1
    else if (status === 'absent') summary.absent += 1
    else if (status === 'other') summary.other += 1
    if (status === 'present') summary.availableForExternalDuty += 1
    return {
      id: teacher.id,
      teacherId: teacher.teacherCode,
      teacherCode: teacher.teacherCode,
      name: teacher.user.name,
      subjects: teacher.subjects,
      assignedClasses: teacher.assignedClasses,
      status,
      isAvailableForExternalDuty: status === 'present',
    }
  })

  return {
    date: query.date,
    schoolId: user.school.id,
    summary,
    teachers: serializedTeachers,
  }
}

// Re-export helper for leaves route if needed.
export { serializeLeave }

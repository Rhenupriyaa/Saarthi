import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { parseDateOnly } from '../../utils/dates.js'
import {
  assertCanAccessTeacherRecord,
  assertTeacherRole,
  requireTeacherInSchool,
} from './teacher.access.js'
import { TO_PRISMA_LEAVE_TYPE } from './teacher.constants.js'
import type { CreateLeaveInput, LeaveHistoryQuery } from './teacher.schemas.js'
import { leaveRecordInclude, serializeLeave } from './teacher.serializers.js'

export async function createTeacherLeave(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  input: CreateLeaveInput,
) {
  assertTeacherRole(user)
  const teacher = await requireTeacherInSchool(user, teacherIdOrCode)
  assertCanAccessTeacherRecord(user, teacher)

  const startDate = parseDateOnly(input.startDate)
  const endDate = parseDateOnly(input.endDate)
  const prismaLeaveType = TO_PRISMA_LEAVE_TYPE[input.leaveType]

  const leave = await prisma.$transaction(async (tx) => {
    const overlappingLeave = await tx.leaveRecord.findFirst({
      where: {
        schoolId: user.school.id,
        teacherId: teacher.id,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true, startDate: true, endDate: true },
    })
    if (overlappingLeave) {
      throw new AppError(
        'Teacher already has a leave record overlapping this date range',
        409,
        'LEAVE_CONFLICT',
        {
          leaveId: overlappingLeave.id,
          startDate: overlappingLeave.startDate.toISOString().slice(0, 10),
          endDate: overlappingLeave.endDate.toISOString().slice(0, 10),
        },
      )
    }

    const conflictingAttendance = await tx.teacherAttendanceEntry.findFirst({
      where: {
        schoolId: user.school.id,
        teacherId: teacher.id,
        date: { gte: startDate, lte: endDate },
        status: { not: 'ON_LEAVE' },
      },
      select: { id: true, date: true, status: true },
    })
    if (conflictingAttendance) {
      throw new AppError(
        'Leave conflicts with an existing teacher attendance record for this date range',
        409,
        'ATTENDANCE_CONFLICT',
        {
          attendanceEntryId: conflictingAttendance.id,
          date: conflictingAttendance.date.toISOString().slice(0, 10),
          status: conflictingAttendance.status.toLowerCase(),
        },
      )
    }

    return tx.leaveRecord.create({
      data: {
        schoolId: user.school.id,
        teacherId: teacher.id,
        startDate,
        endDate,
        leaveType: prismaLeaveType,
        reason: input.reason ?? null,
        createdById: user.id,
      },
      include: leaveRecordInclude,
    })
  })

  return serializeLeave(leave)
}

export async function listTeacherLeaves(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  query: LeaveHistoryQuery,
) {
  assertTeacherRole(user)
  const teacher = await requireTeacherInSchool(user, teacherIdOrCode)
  assertCanAccessTeacherRecord(user, teacher)

  const where: Prisma.LeaveRecordWhereInput = {
    schoolId: user.school.id,
    teacherId: teacher.id,
  }
  if (query.leaveType) {
    where.leaveType = TO_PRISMA_LEAVE_TYPE[query.leaveType]
  }
  if (query.from) {
    where.endDate = { gte: parseDateOnly(query.from) }
  }
  if (query.to) {
    where.startDate = { lte: parseDateOnly(query.to) }
  }

  const leaves = await prisma.leaveRecord.findMany({
    where,
    include: leaveRecordInclude,
    orderBy: [{ startDate: 'desc' }, { endDate: 'desc' }],
  })

  return {
    teacherId: teacher.id,
    teacherCode: teacher.teacherCode,
    teacherName: teacher.user.name,
    from: query.from ?? null,
    to: query.to ?? null,
    leaves: leaves.map(serializeLeave),
  }
}

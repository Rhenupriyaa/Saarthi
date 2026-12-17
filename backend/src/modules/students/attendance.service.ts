import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import { hasPrismaErrorCode } from '../../utils/prismaErrors.js'
import { findAccessibleStudent } from './student.access.js'
import { TO_PRISMA_ATTENDANCE } from './student.constants.js'
import type {
  AttendanceHistoryQuery,
  RecordAttendanceInput,
  UpdateAttendanceInput,
} from './student.schemas.js'
import {
  attendanceEntryInclude,
  serializeAttendanceEntry,
  summarizeAttendance,
} from './student.serializers.js'

export async function recordAttendance(
  user: AuthenticatedUser,
  studentId: string,
  input: RecordAttendanceInput,
) {
  const student = await findAccessibleStudent(user, studentId)
  const today = getLocalTodayDateOnly()
  if (input.date > today) {
    throw new AppError('Attendance cannot be recorded for a future date', 400, 'INVALID_DATE')
  }

  const dateValue = parseDateOnly(input.date)
  const prismaStatus = TO_PRISMA_ATTENDANCE[input.status]

  try {
    const entry = await prisma.$transaction(async (tx) => {
      const existing = await tx.studentAttendanceEntry.findUnique({
        where: {
          studentId_date: {
            studentId: student.id,
            date: dateValue,
          },
        },
      })
      if (existing) {
        throw new AppError(
          'Attendance has already been recorded for this student and date',
          409,
          'ATTENDANCE_EXISTS',
        )
      }

      const created = await tx.studentAttendanceEntry.create({
        data: {
          schoolId: user.school.id,
          studentId: student.id,
          date: dateValue,
          status: prismaStatus,
          recordedById: user.id,
        },
      })

      await tx.studentAttendanceAuditEntry.create({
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

      return tx.studentAttendanceEntry.findUniqueOrThrow({
        where: { id: created.id },
        include: attendanceEntryInclude,
      })
    })

    return serializeAttendanceEntry(entry)
  } catch (err) {
    if (hasPrismaErrorCode(err, 'P2002')) {
      throw new AppError(
        'Attendance has already been recorded for this student and date',
        409,
        'ATTENDANCE_EXISTS',
      )
    }
    throw err
  }
}

export async function updateAttendance(
  user: AuthenticatedUser,
  studentId: string,
  dateOnly: string,
  input: UpdateAttendanceInput,
) {
  const student = await findAccessibleStudent(user, studentId)
  const today = getLocalTodayDateOnly()
  if (dateOnly > today) {
    throw new AppError('Attendance cannot be recorded for a future date', 400, 'INVALID_DATE')
  }

  const dateValue = parseDateOnly(dateOnly)
  const existing = await prisma.studentAttendanceEntry.findUnique({
    where: {
      studentId_date: {
        studentId: student.id,
        date: dateValue,
      },
    },
  })

  if (!existing || existing.schoolId !== user.school.id) {
    throw new AppError('Attendance entry not found', 404, 'NOT_FOUND')
  }

  const isSameDay = dateOnly === today
  const isLead = user.role === 'teacher' && user.isAuthorisedSchoolLead

  if (!isSameDay && !isLead) {
    throw new AppError(
      'Historical attendance corrections require Authorised School Lead approval',
      403,
      'LEAD_APPROVAL_REQUIRED',
    )
  }

  const nextStatus = TO_PRISMA_ATTENDANCE[input.status]

  const entry = await prisma.$transaction(async (tx) => {
    await tx.studentAttendanceEntry.update({
      where: { id: existing.id },
      data: { status: nextStatus },
    })

    await tx.studentAttendanceAuditEntry.create({
      data: {
        attendanceEntryId: existing.id,
        previousStatus: existing.status,
        updatedStatus: nextStatus,
        changedById: user.id,
        isSameDayEdit: isSameDay,
        isLeadApproved: !isSameDay,
        notes: input.notes ?? null,
      },
    })

    return tx.studentAttendanceEntry.findUniqueOrThrow({
      where: { id: existing.id },
      include: attendanceEntryInclude,
    })
  })

  return serializeAttendanceEntry(entry)
}

export async function getAttendanceHistory(
  user: AuthenticatedUser,
  studentId: string,
  query: AttendanceHistoryQuery,
) {
  const student = await findAccessibleStudent(user, studentId)
  const dateFilter: Prisma.DateTimeFilter = {}
  if (query.from) dateFilter.gte = parseDateOnly(query.from)
  if (query.to) dateFilter.lte = parseDateOnly(query.to)

  const where: Prisma.StudentAttendanceEntryWhereInput = {
    schoolId: user.school.id,
    studentId: student.id,
  }
  if (query.from || query.to) where.date = dateFilter
  if (query.status) where.status = TO_PRISMA_ATTENDANCE[query.status]

  const entries = await prisma.studentAttendanceEntry.findMany({
    where,
    include: attendanceEntryInclude,
    orderBy: { date: 'asc' },
  })

  return {
    studentId: student.id,
    studentCode: student.studentCode,
    from: query.from ?? null,
    to: query.to ?? null,
    summary: summarizeAttendance(entries),
    entries: entries.map(serializeAttendanceEntry),
  }
}

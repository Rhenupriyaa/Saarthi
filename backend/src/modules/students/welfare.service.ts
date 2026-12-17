import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { formatDateOnly, getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import { calculateAbsenceAlert } from './alert.utils.js'
import {
  assertAuthorisedSchoolLead,
  assertSchoolQueryMatch,
  assertStudentClassAccess,
  buildStudentScopeWhere,
  findAccessibleStudent,
} from './student.access.js'
import {
  TO_PRISMA_DROPOUT_REASON,
  TO_PRISMA_FOLLOW_UP_OUTCOME,
  TO_PRISMA_FOLLOW_UP_PROMPT,
  TO_PRISMA_VERIFICATION,
} from './student.constants.js'
import type {
  CreateDropoutInput,
  CreateFollowUpInput,
  CreateReEnrolmentInput,
  FollowUpQueueQuery,
  UpdateDropoutInput,
  UpdateFollowUpInput,
  WelfareAlertsQuery,
} from './student.schemas.js'
import {
  dropoutInclude,
  followUpInclude,
  reEnrolmentInclude,
  serializeDropout,
  serializeFollowUp,
  serializeReEnrolment,
  serializeStudentSummary,
  studentSummarySelect,
} from './student.serializers.js'
import { getSchoolAlertThresholds } from './student.settings.js'

export async function createDropout(
  user: AuthenticatedUser,
  studentId: string,
  input: CreateDropoutInput,
) {
  assertAuthorisedSchoolLead(user)
  const student = await findAccessibleStudent(user, studentId)
  const today = getLocalTodayDateOnly()
  if (input.dropoutDate > today) {
    throw new AppError('Dropout date cannot be in the future', 400, 'INVALID_DATE')
  }

  const dropout = await prisma.$transaction(async (tx) => {
    const latestDropout = await tx.dropoutRecord.findFirst({
      where: { schoolId: user.school.id, studentId: student.id },
      orderBy: { dropoutDate: 'desc' },
    })
    const latestReEnrolment = await tx.reEnrolmentRecord.findFirst({
      where: { schoolId: user.school.id, studentId: student.id },
      orderBy: { reEnrolmentDate: 'desc' },
    })

    const currentlyDroppedOut =
      student.enrolmentStatus === 'DROPPED_OUT' ||
      (latestDropout !== null &&
        (!latestReEnrolment ||
          latestReEnrolment.reEnrolmentDate <= latestDropout.dropoutDate))

    if (currentlyDroppedOut) {
      throw new AppError(
        'Student is already recorded as dropped out',
        409,
        'ALREADY_DROPPED_OUT',
      )
    }

    if (
      latestReEnrolment &&
      input.dropoutDate <= formatDateOnly(latestReEnrolment.reEnrolmentDate)
    ) {
      throw new AppError(
        'Dropout date must be after the most recent re-enrolment date',
        400,
        'INVALID_DATE_SEQUENCE',
      )
    }

    const created = await tx.dropoutRecord.create({
      data: {
        schoolId: user.school.id,
        studentId: student.id,
        dropoutDate: parseDateOnly(input.dropoutDate),
        reasonCategory: TO_PRISMA_DROPOUT_REASON[input.reasonCategory],
        verificationStatus: TO_PRISMA_VERIFICATION[input.verificationStatus ?? 'unknown'],
        recordedById: user.id,
        notes: input.notes ?? null,
      },
      include: dropoutInclude,
    })

    await tx.student.update({
      where: { id: student.id },
      data: { enrolmentStatus: 'DROPPED_OUT' },
    })

    return created
  })

  return serializeDropout(dropout)
}

export async function updateDropoutReason(
  user: AuthenticatedUser,
  studentId: string,
  dropoutId: string,
  input: UpdateDropoutInput,
) {
  assertAuthorisedSchoolLead(user)
  const student = await findAccessibleStudent(user, studentId)

  const dropout = await prisma.dropoutRecord.findFirst({
    where: {
      id: dropoutId,
      studentId: student.id,
      schoolId: user.school.id,
    },
  })
  if (!dropout) {
    throw new AppError('Dropout record not found', 404, 'NOT_FOUND')
  }

  const nextReason = input.reasonCategory
    ? TO_PRISMA_DROPOUT_REASON[input.reasonCategory]
    : dropout.reasonCategory
  const nextVerification = input.verificationStatus
    ? TO_PRISMA_VERIFICATION[input.verificationStatus]
    : dropout.verificationStatus

  if (
    nextReason === dropout.reasonCategory &&
    nextVerification === dropout.verificationStatus
  ) {
    throw new AppError('No dropout reason or verification changes supplied', 400, 'NO_CHANGES')
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.reasonAuditEntry.create({
      data: {
        dropoutRecordId: dropout.id,
        previousReason: dropout.reasonCategory,
        updatedReason: nextReason,
        previousVerification: dropout.verificationStatus,
        updatedVerification: nextVerification,
        changedById: user.id,
        notes: input.notes ?? null,
      },
    })

    return tx.dropoutRecord.update({
      where: { id: dropout.id },
      data: {
        reasonCategory: nextReason,
        verificationStatus: nextVerification,
      },
      include: dropoutInclude,
    })
  })

  return serializeDropout(updated)
}

export async function createReEnrolment(
  user: AuthenticatedUser,
  studentId: string,
  input: CreateReEnrolmentInput,
) {
  assertAuthorisedSchoolLead(user)
  const student = await findAccessibleStudent(user, studentId)
  const today = getLocalTodayDateOnly()
  if (input.reEnrolmentDate > today) {
    throw new AppError('Re-enrolment date cannot be in the future', 400, 'INVALID_DATE')
  }

  const record = await prisma.$transaction(async (tx) => {
    const latestDropout = await tx.dropoutRecord.findFirst({
      where: { schoolId: user.school.id, studentId: student.id },
      orderBy: { dropoutDate: 'desc' },
    })
    const latestReEnrolment = await tx.reEnrolmentRecord.findFirst({
      where: { schoolId: user.school.id, studentId: student.id },
      orderBy: { reEnrolmentDate: 'desc' },
    })

    if (
      !latestDropout ||
      student.enrolmentStatus !== 'DROPPED_OUT' ||
      (latestReEnrolment &&
        latestReEnrolment.reEnrolmentDate >= latestDropout.dropoutDate)
    ) {
      throw new AppError(
        'Student must be currently dropped out to record re-enrolment',
        409,
        'NOT_DROPPED_OUT',
      )
    }

    if (input.reEnrolmentDate <= formatDateOnly(latestDropout.dropoutDate)) {
      throw new AppError(
        'Re-enrolment date must be after the most recent dropout date',
        400,
        'INVALID_DATE_SEQUENCE',
      )
    }

    const created = await tx.reEnrolmentRecord.create({
      data: {
        schoolId: user.school.id,
        studentId: student.id,
        reEnrolmentDate: parseDateOnly(input.reEnrolmentDate),
        recordedById: user.id,
        notes: input.notes ?? null,
      },
      include: reEnrolmentInclude,
    })

    await tx.student.update({
      where: { id: student.id },
      data: { enrolmentStatus: 'ENROLLED' },
    })

    return created
  })

  return serializeReEnrolment(record)
}

export async function createFollowUp(
  user: AuthenticatedUser,
  studentId: string,
  input: CreateFollowUpInput,
) {
  const student = await findAccessibleStudent(user, studentId)

  if (input.dropoutRecordId) {
    const dropout = await prisma.dropoutRecord.findFirst({
      where: {
        id: input.dropoutRecordId,
        studentId: student.id,
        schoolId: user.school.id,
      },
    })
    if (!dropout) {
      throw new AppError('Dropout record not found', 404, 'NOT_FOUND')
    }
  }

  const followUp = await prisma.followUpRecord.create({
    data: {
      schoolId: user.school.id,
      studentId: student.id,
      dropoutRecordId: input.dropoutRecordId ?? null,
      promptedBy: input.promptedBy
        ? TO_PRISMA_FOLLOW_UP_PROMPT[input.promptedBy]
        : null,
      date: parseDateOnly(input.date),
      responsibleStaff: input.responsibleStaff,
      actionTaken: input.actionTaken,
      outcome: TO_PRISMA_FOLLOW_UP_OUTCOME[input.outcome ?? 'pending'],
      notes: input.notes ?? null,
      createdById: user.id,
    },
    include: followUpInclude,
  })

  return serializeFollowUp(followUp)
}

export async function updateFollowUp(
  user: AuthenticatedUser,
  studentId: string,
  followUpId: string,
  input: UpdateFollowUpInput,
) {
  const student = await findAccessibleStudent(user, studentId)
  const existing = await prisma.followUpRecord.findFirst({
    where: {
      id: followUpId,
      studentId: student.id,
      schoolId: user.school.id,
    },
  })
  if (!existing) {
    throw new AppError('Follow-up record not found', 404, 'NOT_FOUND')
  }

  const data: Prisma.FollowUpRecordUncheckedUpdateInput = {}
  if (input.outcome !== undefined) {
    data.outcome = TO_PRISMA_FOLLOW_UP_OUTCOME[input.outcome]
  }
  if (input.notes !== undefined) {
    data.notes = input.notes
  }

  const updated = await prisma.followUpRecord.update({
    where: { id: existing.id },
    data,
    include: followUpInclude,
  })
  return serializeFollowUp(updated)
}

export async function listStudentFollowUps(user: AuthenticatedUser, studentId: string) {
  const student = await findAccessibleStudent(user, studentId)
  const followUps = await prisma.followUpRecord.findMany({
    where: { schoolId: user.school.id, studentId: student.id },
    include: followUpInclude,
    orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
  })
  return {
    studentId: student.id,
    studentCode: student.studentCode,
    followUps: followUps.map((followUp) => serializeFollowUp(followUp)),
  }
}

export async function listFollowUpQueue(
  user: AuthenticatedUser,
  query: FollowUpQueueQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)

  const studentFilters: Prisma.StudentWhereInput[] = [buildStudentScopeWhere(user)]
  if (query.studentId) {
    studentFilters.push({
      OR: [{ id: query.studentId }, { studentCode: query.studentId }],
    })
  }
  if (query.className) studentFilters.push({ className: query.className })
  if (query.section) studentFilters.push({ section: query.section })

  const where: Prisma.FollowUpRecordWhereInput = {
    schoolId: user.school.id,
    student: { is: { AND: studentFilters } },
  }
  if (query.open === true) {
    where.outcome = 'PENDING'
  } else if (query.outcome) {
    where.outcome = TO_PRISMA_FOLLOW_UP_OUTCOME[query.outcome]
  } else if (query.open === false) {
    where.outcome = { not: 'PENDING' }
  }

  const skip = (query.page - 1) * query.limit
  const [records, total] = await Promise.all([
    prisma.followUpRecord.findMany({
      where,
      include: {
        ...followUpInclude,
        student: { select: studentSummarySelect },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
      skip,
      take: query.limit,
    }),
    prisma.followUpRecord.count({ where }),
  ])

  return {
    followUps: records.map((record) => serializeFollowUp(record, record.student)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
      hasNextPage: query.page * query.limit < total,
      hasPreviousPage: query.page > 1,
    },
  }
}

export async function listWelfareAlerts(
  user: AuthenticatedUser,
  query: WelfareAlertsQuery,
) {
  assertSchoolQueryMatch(user, query.schoolId)
  const thresholds = await getSchoolAlertThresholds(user.school.id)
  const asOfDate = getLocalTodayDateOnly()

  const studentFilters: Prisma.StudentWhereInput[] = [buildStudentScopeWhere(user)]
  if (query.className) studentFilters.push({ className: query.className })
  if (query.section) studentFilters.push({ section: query.section })

  const students = await prisma.student.findMany({
    where: { AND: studentFilters },
    select: {
      ...studentSummarySelect,
      attendanceEntries: {
        select: { date: true, status: true },
        orderBy: { date: 'asc' },
      },
    },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { name: 'asc' }],
  })

  const alerts = students
    .map((student) => ({
      student,
      alert: calculateAbsenceAlert(student.attendanceEntries, thresholds, asOfDate),
    }))
    .filter((item) => item.alert.hasAlert)
    .map((item) => ({
      student: serializeStudentSummary(item.student),
      alert: {
        ...item.alert,
        asOfDate,
      },
    }))

  return {
    asOfDate,
    thresholds,
    total: alerts.length,
    alerts,
  }
}

export async function getStudentAlert(user: AuthenticatedUser, studentId: string) {
  const student = await prisma.student.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: studentId }, { studentCode: studentId }],
    },
    include: {
      attendanceEntries: {
        select: { date: true, status: true },
        orderBy: { date: 'asc' },
      },
    },
  })
  if (!student) {
    throw new AppError('Student not found', 404, 'NOT_FOUND')
  }
  assertStudentClassAccess(user, student)

  const thresholds = await getSchoolAlertThresholds(user.school.id)
  const asOfDate = getLocalTodayDateOnly()
  const alert = calculateAbsenceAlert(student.attendanceEntries, thresholds, asOfDate)

  return {
    student: serializeStudentSummary(student),
    alert: {
      ...alert,
      asOfDate,
    },
  }
}

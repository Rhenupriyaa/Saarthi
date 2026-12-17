import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'
import { hasPrismaErrorCode } from '../../utils/prismaErrors.js'
import { calculateAbsenceAlert } from './alert.utils.js'
import {
  assertClassAccess,
  assertSchoolQueryMatch,
  assertStudentClassAccess,
  buildStudentScopeWhere,
} from './student.access.js'
import {
  TO_PRISMA_ENROLMENT,
  TO_PRISMA_GENDER,
} from './student.constants.js'
import type {
  CreateStudentInput,
  ListStudentsQuery,
  UpdateStudentInput,
} from './student.schemas.js'
import {
  serializeStudentDetail,
  serializeStudentSummary,
  studentDetailInclude,
  studentSummarySelect,
} from './student.serializers.js'
import { getSchoolAlertThresholds } from './student.settings.js'

export async function listStudents(user: AuthenticatedUser, query: ListStudentsQuery) {
  assertSchoolQueryMatch(user, query.schoolId)

  const filters: Prisma.StudentWhereInput[] = []
  if (query.search) {
    filters.push({
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { studentCode: { contains: query.search, mode: 'insensitive' } },
      ],
    })
  }
  if (query.className) filters.push({ className: query.className })
  if (query.section) filters.push({ section: query.section })
  if (query.status) {
    filters.push({ enrolmentStatus: TO_PRISMA_ENROLMENT[query.status] })
  }

  const where: Prisma.StudentWhereInput = {
    AND: [buildStudentScopeWhere(user), ...filters],
  }
  const skip = (query.page - 1) * query.limit

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      select: studentSummarySelect,
      orderBy: [{ className: 'asc' }, { section: 'asc' }, { name: 'asc' }],
      skip,
      take: query.limit,
    }),
    prisma.student.count({ where }),
  ])

  return {
    students: students.map(serializeStudentSummary),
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

export async function getStudentProfile(user: AuthenticatedUser, studentId: string) {
  const student = await prisma.student.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: studentId }, { studentCode: studentId }],
    },
    include: studentDetailInclude,
  })

  if (!student) {
    throw new AppError('Student not found', 404, 'NOT_FOUND')
  }
  assertStudentClassAccess(user, student)

  const thresholds = await getSchoolAlertThresholds(user.school.id)
  const asOfDate = getLocalTodayDateOnly()
  const alert = calculateAbsenceAlert(student.attendanceEntries, thresholds, asOfDate)

  return serializeStudentDetail(student, alert, asOfDate)
}

export async function createStudent(user: AuthenticatedUser, input: CreateStudentInput) {
  assertClassAccess(user, input.className, input.section)

  try {
    const student = await prisma.student.create({
      data: {
        schoolId: user.school.id,
        studentCode: input.studentCode,
        name: input.name,
        className: input.className,
        section: input.section,
        gender: TO_PRISMA_GENDER[input.gender],
        dob: parseDateOnly(input.dob),
        guardianName: input.guardianName,
        contactNumber: input.contactNumber,
        enrolmentStatus: 'ENROLLED',
      },
      select: studentSummarySelect,
    })
    return serializeStudentSummary(student)
  } catch (err) {
    if (hasPrismaErrorCode(err, 'P2002')) {
      throw new AppError(
        'A student with this student code already exists in the school',
        409,
        'STUDENT_CODE_CONFLICT',
      )
    }
    throw err
  }
}

export async function updateStudent(
  user: AuthenticatedUser,
  studentId: string,
  input: UpdateStudentInput,
) {
  const existing = await prisma.student.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: studentId }, { studentCode: studentId }],
    },
  })
  if (!existing) {
    throw new AppError('Student not found', 404, 'NOT_FOUND')
  }
  assertStudentClassAccess(user, existing)

  const targetClassName = input.className ?? existing.className
  const targetSection = input.section ?? existing.section
  assertClassAccess(user, targetClassName, targetSection)

  const data: Prisma.StudentUncheckedUpdateInput = {}
  if (input.studentCode !== undefined) data.studentCode = input.studentCode
  if (input.name !== undefined) data.name = input.name
  if (input.className !== undefined) data.className = input.className
  if (input.section !== undefined) data.section = input.section
  if (input.gender !== undefined) data.gender = TO_PRISMA_GENDER[input.gender]
  if (input.dob !== undefined) data.dob = parseDateOnly(input.dob)
  if (input.guardianName !== undefined) data.guardianName = input.guardianName
  if (input.contactNumber !== undefined) data.contactNumber = input.contactNumber

  try {
    const updated = await prisma.student.update({
      where: { id: existing.id },
      data,
      select: studentSummarySelect,
    })
    return serializeStudentSummary(updated)
  } catch (err) {
    if (hasPrismaErrorCode(err, 'P2002')) {
      throw new AppError(
        'A student with this student code already exists in the school',
        409,
        'STUDENT_CODE_CONFLICT',
      )
    }
    throw err
  }
}



import type { Prisma, Student } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { AppError } from '../../middleware/errorHandler.js'

function parseAssignedClass(value: string): { className: string; section?: string } {
  const separator = value.indexOf('-')
  if (separator <= 0) return { className: value }
  return {
    className: value.slice(0, separator),
    section: value.slice(separator + 1),
  }
}

export function isClassAssignedToTeacher(
  user: AuthenticatedUser,
  className: string,
  section: string,
): boolean {
  if (user.isAuthorisedSchoolLead) return true
  const assigned = user.teacherProfile?.assignedClasses ?? []
  return assigned.some((entry) => {
    const parsed = parseAssignedClass(entry)
    if (parsed.className !== className) return false
    return parsed.section === undefined || parsed.section === section
  })
}

export function assertClassAccess(
  user: AuthenticatedUser,
  className: string,
  section: string,
): void {
  if (!isClassAssignedToTeacher(user, className, section)) {
    throw new AppError(
      'You do not have permission to access students in this class',
      403,
      'FORBIDDEN',
    )
  }
}

export function buildStudentScopeWhere(user: AuthenticatedUser): Prisma.StudentWhereInput {
  const base: Prisma.StudentWhereInput = { schoolId: user.school.id }
  if (user.isAuthorisedSchoolLead) return base

  const assigned = user.teacherProfile?.assignedClasses ?? []
  if (assigned.length === 0) {
    return { ...base, id: { in: [] } }
  }

  const classConditions: Prisma.StudentWhereInput[] = assigned.map((entry) => {
    const parsed = parseAssignedClass(entry)
    return parsed.section
      ? { className: parsed.className, section: parsed.section }
      : { className: parsed.className }
  })

  return { ...base, OR: classConditions }
}

export function assertStudentClassAccess(
  user: AuthenticatedUser,
  student: Pick<Student, 'schoolId' | 'className' | 'section'>,
): void {
  if (student.schoolId !== user.school.id) {
    throw new AppError('Student not found', 404, 'NOT_FOUND')
  }
  if (!isClassAssignedToTeacher(user, student.className, student.section)) {
    throw new AppError(
      'You do not have permission to access this student',
      403,
      'FORBIDDEN',
    )
  }
}

export async function findAccessibleStudent(
  user: AuthenticatedUser,
  studentIdOrCode: string,
  db: Prisma.TransactionClient = prisma,
): Promise<Student> {
  const student = await db.student.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: studentIdOrCode }, { studentCode: studentIdOrCode }],
    },
  })

  if (!student) {
    throw new AppError('Student not found', 404, 'NOT_FOUND')
  }

  assertStudentClassAccess(user, student)
  return student
}

export function assertSchoolQueryMatch(user: AuthenticatedUser, schoolId?: string): void {
  if (schoolId && schoolId !== user.school.id) {
    throw new AppError('Cross-school access is not permitted', 403, 'FORBIDDEN')
  }
}

export function assertAuthorisedSchoolLead(user: AuthenticatedUser): void {
  if (user.role !== 'teacher' || !user.isAuthorisedSchoolLead) {
    throw new AppError('Authorised School Lead permission required', 403, 'FORBIDDEN')
  }
}

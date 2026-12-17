import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { AppError } from '../../middleware/errorHandler.js'

export function isAuthorisedSchoolLead(user: AuthenticatedUser): boolean {
  return user.role === 'teacher' && user.isAuthorisedSchoolLead
}

export function assertAuthorisedSchoolLead(user: AuthenticatedUser): void {
  if (!isAuthorisedSchoolLead(user)) {
    throw new AppError('Authorised School Lead permission required', 403, 'FORBIDDEN')
  }
}

export function assertTeacherRole(user: AuthenticatedUser): void {
  if (user.role !== 'teacher') {
    throw new AppError('Teacher access required', 403, 'FORBIDDEN')
  }
}

export function assertSchoolQueryMatch(user: AuthenticatedUser, schoolId?: string): void {
  if (schoolId && schoolId !== user.school.id) {
    throw new AppError('Cross-school access is not permitted', 403, 'FORBIDDEN')
  }
}

export function isOwnTeacherProfile(
  user: AuthenticatedUser,
  teacher: { id: string; userId: string },
): boolean {
  return Boolean(
    user.teacherProfile &&
      (user.teacherProfile.id === teacher.id || user.id === teacher.userId),
  )
}

export function assertCanAccessTeacherRecord(
  user: AuthenticatedUser,
  teacher: { id: string; userId: string },
  options: { write?: boolean; date?: string; today?: string } = {},
): void {
  const isLead = isAuthorisedSchoolLead(user)
  const own = isOwnTeacherProfile(user, teacher)

  if (isLead) return

  if (!own) {
    throw new AppError(
      'You do not have permission to access another teacher\'s records',
      403,
      'FORBIDDEN',
    )
  }

  if (options.write) {
    if (options.date && options.today && options.date < options.today) {
      throw new AppError(
        'Historical teacher attendance corrections require Authorised School Lead approval',
        403,
        'LEAD_APPROVAL_REQUIRED',
      )
    }
    if (options.date && options.today && options.date > options.today) {
      throw new AppError('Attendance cannot be recorded for a future date', 400, 'INVALID_DATE')
    }
  }
}

export async function findTeacherInSchool(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  db: Prisma.TransactionClient = prisma,
) {
  return db.teacherProfile.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: teacherIdOrCode }, { teacherCode: teacherIdOrCode }],
    },
    include: {
      user: { select: { id: true, name: true, isActive: true } },
    },
  })
}

export async function requireTeacherInSchool(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  db: Prisma.TransactionClient = prisma,
) {
  const teacher = await findTeacherInSchool(user, teacherIdOrCode, db)
  if (!teacher) {
    throw new AppError('Teacher not found', 404, 'NOT_FOUND')
  }
  return teacher
}

export async function requireTeacherByProfileId(
  user: AuthenticatedUser,
  teacherId: string,
  db: Prisma.TransactionClient = prisma,
) {
  const teacher = await db.teacherProfile.findFirst({
    where: { id: teacherId, schoolId: user.school.id },
    include: {
      user: { select: { id: true, name: true, isActive: true } },
    },
  })
  if (!teacher) {
    throw new AppError('Teacher not found in your school', 404, 'NOT_FOUND')
  }
  return teacher
}

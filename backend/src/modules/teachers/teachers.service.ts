import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly } from '../../utils/dates.js'
import { hashPassword } from '../../utils/password.js'
import { hasPrismaErrorCode } from '../../utils/prismaErrors.js'
import {
  assertAuthorisedSchoolLead,
  assertSchoolQueryMatch,
  assertTeacherRole,
  isAuthorisedSchoolLead,
} from './teacher.access.js'
import type {
  CreateTeacherInput,
  ListTeachersQuery,
  UpdateAssignedClassesInput,
  UpdateLeadStatusInput,
  UpdateTeacherInput,
} from './teacher.schemas.js'
import {
  serializeTeacher,
  teacherWithUserSelect,
} from './teacher.serializers.js'
import { getTeacherStatusFromContext, loadStaffingContext } from './staffing.utils.js'

async function assertEmailAvailable(
  email: string,
  excludeUserId: string | undefined,
  db: Prisma.TransactionClient,
) {
  const existing = await db.user.findFirst({
    where: {
      email: { equals: email, mode: 'insensitive' },
      ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
    },
    select: { id: true },
  })
  if (existing) {
    throw new AppError('A user with this email already exists', 409, 'EMAIL_EXISTS')
  }
}

async function assertTeacherCodeAvailable(
  schoolId: string,
  teacherCode: string,
  excludeTeacherId: string | undefined,
  db: Prisma.TransactionClient,
) {
  const existing = await db.teacherProfile.findFirst({
    where: {
      schoolId,
      teacherCode: { equals: teacherCode, mode: 'insensitive' },
      ...(excludeTeacherId ? { id: { not: excludeTeacherId } } : {}),
    },
    select: { id: true },
  })
  if (existing) {
    throw new AppError(
      'A teacher with this teacher code already exists in your school',
      409,
      'TEACHER_CODE_EXISTS',
    )
  }
}

async function assertNotRemovingLastLead(
  schoolId: string,
  targetUserId: string,
  nextIsActive: boolean,
  nextIsLead: boolean,
  db: Prisma.TransactionClient,
) {
  if (nextIsActive && nextIsLead) return
  const otherLeads = await db.user.count({
    where: {
      schoolId,
      category: 'TEACHER',
      isAuthorisedSchoolLead: true,
      isActive: true,
      id: { not: targetUserId },
    },
  })
  if (otherLeads === 0) {
    throw new AppError(
      'At least one active Authorised School Lead must remain in the school',
      400,
      'LAST_SCHOOL_LEAD',
    )
  }
}

export async function listTeachers(user: AuthenticatedUser, query: ListTeachersQuery) {
  assertTeacherRole(user)
  assertSchoolQueryMatch(user, query.schoolId)
  const isLead = isAuthorisedSchoolLead(user)

  const where: Prisma.TeacherProfileWhereInput = {
    schoolId: user.school.id,
  }

  const userFilter: Prisma.UserWhereInput = {}
  if (query.isSchoolLead !== undefined) {
    userFilter.isAuthorisedSchoolLead = query.isSchoolLead
  }
  if (query.isActive !== undefined) {
    userFilter.isActive = query.isActive
  }
  if (Object.keys(userFilter).length > 0) {
    where.user = { is: userFilter }
  }

  if (query.subject) {
    where.subjects = { has: query.subject }
  }
  if (query.assignedClass) {
    where.assignedClasses = { has: query.assignedClass }
  }
  if (query.search) {
    const search = query.search
    where.OR = [
      { teacherCode: { contains: search, mode: 'insensitive' } },
      { subjects: { has: search } },
      { user: { is: { name: { contains: search, mode: 'insensitive' } } } },
      { user: { is: { email: { contains: search, mode: 'insensitive' } } } },
    ]
  }

  const records = await prisma.teacherProfile.findMany({
    where,
    select: teacherWithUserSelect,
  })

  let filtered = records
  if (query.status) {
    const date = query.date ?? getLocalTodayDateOnly()
    const context = await loadStaffingContext(user.school.id, date, date)
    filtered = records.filter(
      (record) =>
        getTeacherStatusFromContext(context, record.id, date) === query.status,
    )
  }

  filtered.sort((a, b) => a.user.name.localeCompare(b.user.name))

  const total = filtered.length
  const start = (query.page - 1) * query.limit
  const pageRecords = filtered.slice(start, start + query.limit)

  return {
    teachers: pageRecords.map((record) =>
      serializeTeacher(record, {
        includeSensitive: isLead || record.id === user.teacherProfile?.id,
      }),
    ),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  }
}

export async function getTeacher(user: AuthenticatedUser, teacherIdOrCode: string) {
  assertTeacherRole(user)
  const teacher = await prisma.teacherProfile.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: teacherIdOrCode }, { teacherCode: teacherIdOrCode }],
    },
    select: teacherWithUserSelect,
  })
  if (!teacher) {
    throw new AppError('Teacher not found', 404, 'NOT_FOUND')
  }

  const isLead = isAuthorisedSchoolLead(user)
  const isSelf = teacher.id === user.teacherProfile?.id || teacher.userId === user.id
  return serializeTeacher(teacher, { includeSensitive: isLead || isSelf })
}

export async function createTeacher(user: AuthenticatedUser, input: CreateTeacherInput) {
  assertAuthorisedSchoolLead(user)

  try {
    const teacher = await prisma.$transaction(async (tx) => {
      await assertEmailAvailable(input.email, undefined, tx)
      await assertTeacherCodeAvailable(user.school.id, input.teacherCode, undefined, tx)
      const passwordHash = await hashPassword(input.password)

      const createdUser = await tx.user.create({
        data: {
          schoolId: user.school.id,
          email: input.email,
          passwordHash,
          name: input.name,
          category: 'TEACHER' as const,
          isAuthorisedSchoolLead: input.isAuthorisedSchoolLead,
        },
        select: { id: true },
      })

      const profile = await tx.teacherProfile.create({
        data: {
          userId: createdUser.id,
          schoolId: user.school.id,
          teacherCode: input.teacherCode,
          subjects: input.subjects,
          assignedClasses: input.assignedClasses,
          contactNumber: input.contactNumber,
        },
        select: { id: true },
      })

      return tx.teacherProfile.findUniqueOrThrow({
        where: { id: profile.id },
        select: teacherWithUserSelect,
      })
    })

    return serializeTeacher(teacher, { includeSensitive: true })
  } catch (err) {
    if (hasPrismaErrorCode(err, 'P2002')) {
      throw new AppError(
        'A teacher with this email or teacher code already exists',
        409,
        'TEACHER_EXISTS',
      )
    }
    throw err
  }
}

export async function updateTeacher(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  input: UpdateTeacherInput,
) {
  assertAuthorisedSchoolLead(user)

  try {
    const teacher = await prisma.$transaction(async (tx) => {
      const existing = await tx.teacherProfile.findFirst({
        where: {
          schoolId: user.school.id,
          OR: [{ id: teacherIdOrCode }, { teacherCode: teacherIdOrCode }],
        },
        include: {
          user: {
            select: {
              id: true,
              isActive: true,
              isAuthorisedSchoolLead: true,
            },
          },
        },
      })
      if (!existing) {
        throw new AppError('Teacher not found', 404, 'NOT_FOUND')
      }

      if (input.email !== undefined) {
        await assertEmailAvailable(input.email, existing.userId, tx)
      }
      if (input.teacherCode !== undefined) {
        await assertTeacherCodeAvailable(
          user.school.id,
          input.teacherCode,
          existing.id,
          tx,
        )
      }

      const nextIsActive = input.isActive ?? existing.user.isActive
      const nextIsLead =
        input.isAuthorisedSchoolLead ?? existing.user.isAuthorisedSchoolLead
      if (
        !nextIsActive ||
        !nextIsLead
      ) {
        await assertNotRemovingLastLead(
          user.school.id,
          existing.userId,
          nextIsActive,
          nextIsLead,
          tx,
        )
      }

      const userData: Prisma.UserUpdateInput = {}
      if (input.name !== undefined) userData.name = input.name
      if (input.email !== undefined) userData.email = input.email
      if (input.password !== undefined) {
        userData.passwordHash = await hashPassword(input.password)
      }
      if (input.isAuthorisedSchoolLead !== undefined) {
        userData.isAuthorisedSchoolLead = input.isAuthorisedSchoolLead
      }
      if (input.isActive !== undefined) {
        userData.isActive = input.isActive
      }

      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: existing.userId },
          data: userData,
        })
      }

      const profileData: Prisma.TeacherProfileUpdateInput = {}
      if (input.teacherCode !== undefined) profileData.teacherCode = input.teacherCode
      if (input.subjects !== undefined) profileData.subjects = input.subjects
      if (input.assignedClasses !== undefined) {
        profileData.assignedClasses = input.assignedClasses
      }
      if (input.contactNumber !== undefined) {
        profileData.contactNumber = input.contactNumber
      }
      if (Object.keys(profileData).length > 0) {
        await tx.teacherProfile.update({
          where: { id: existing.id },
          data: profileData,
        })
      }

      return tx.teacherProfile.findUniqueOrThrow({
        where: { id: existing.id },
        select: teacherWithUserSelect,
      })
    })

    return serializeTeacher(teacher, { includeSensitive: true })
  } catch (err) {
    if (hasPrismaErrorCode(err, 'P2002')) {
      throw new AppError(
        'A teacher with this email or teacher code already exists',
        409,
        'TEACHER_EXISTS',
      )
    }
    throw err
  }
}

export async function updateTeacherLeadStatus(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  input: UpdateLeadStatusInput,
) {
  assertAuthorisedSchoolLead(user)

  const existing = await prisma.teacherProfile.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: teacherIdOrCode }, { teacherCode: teacherIdOrCode }],
    },
    include: { user: { select: { id: true, isActive: true } } },
  })
  if (!existing) {
    throw new AppError('Teacher not found', 404, 'NOT_FOUND')
  }

  if (!input.isAuthorisedSchoolLead) {
    await assertNotRemovingLastLead(
      user.school.id,
      existing.userId,
      existing.user.isActive,
      false,
      prisma,
    )
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: existing.userId },
      data: { isAuthorisedSchoolLead: input.isAuthorisedSchoolLead },
    })
  })

  const teacher = await prisma.teacherProfile.findUniqueOrThrow({
    where: { id: existing.id },
    select: teacherWithUserSelect,
  })
  return serializeTeacher(teacher, { includeSensitive: true })
}

export async function updateTeacherAssignedClasses(
  user: AuthenticatedUser,
  teacherIdOrCode: string,
  input: UpdateAssignedClassesInput,
) {
  assertAuthorisedSchoolLead(user)

  const existing = await prisma.teacherProfile.findFirst({
    where: {
      schoolId: user.school.id,
      OR: [{ id: teacherIdOrCode }, { teacherCode: teacherIdOrCode }],
    },
    select: { id: true },
  })
  if (!existing) {
    throw new AppError('Teacher not found', 404, 'NOT_FOUND')
  }

  const teacher = await prisma.teacherProfile.update({
    where: { id: existing.id },
    data: { assignedClasses: input.assignedClasses },
    select: teacherWithUserSelect,
  })
  return serializeTeacher(teacher, { includeSensitive: true })
}

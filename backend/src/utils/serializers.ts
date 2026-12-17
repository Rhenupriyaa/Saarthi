import type { Prisma } from '@prisma/client'
import type { AppRole, PublicUser } from '../types/auth.js'

export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  category: true,
  isAuthorisedSchoolLead: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  school: {
    select: {
      id: true,
      name: true,
    },
  },
  teacherProfile: {
    select: {
      id: true,
      teacherCode: true,
      subjects: true,
      assignedClasses: true,
      contactNumber: true,
    },
  },
} satisfies Prisma.UserSelect

export type SelectedUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>

export function toAppRole(category: SelectedUser['category']): AppRole {
  return category === 'TEACHER' ? 'teacher' : 'volunteer'
}

export function toPublicUser(user: SelectedUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: toAppRole(user.category),
    isAuthorisedSchoolLead: user.category === 'TEACHER' && user.isAuthorisedSchoolLead,
    school: {
      id: user.school.id,
      name: user.school.name,
    },
    teacherProfile: user.teacherProfile
      ? {
          id: user.teacherProfile.id,
          teacherCode: user.teacherProfile.teacherCode,
          subjects: user.teacherProfile.subjects,
          assignedClasses: user.teacherProfile.assignedClasses,
          contactNumber: user.teacherProfile.contactNumber,
        }
      : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

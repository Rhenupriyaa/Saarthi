export type AppRole = 'teacher' | 'volunteer'

export interface PublicTeacherProfile {
  id: string
  teacherCode: string
  subjects: string[]
  assignedClasses: string[]
  contactNumber: string
}

export interface PublicUser {
  id: string
  email: string
  name: string
  role: AppRole
  isAuthorisedSchoolLead: boolean
  school: {
    id: string
    name: string
  }
  teacherProfile: PublicTeacherProfile | null
  createdAt: string
  updatedAt: string
}

export type AuthenticatedUser = PublicUser

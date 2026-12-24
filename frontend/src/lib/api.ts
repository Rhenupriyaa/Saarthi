// Typed API Client & Auth Token Helpers — Saarthi (Phase 6)

const AUTH_TOKEN_KEY = 'saarthi_auth_token'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '')

export type ApiAppRole = 'teacher' | 'volunteer'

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
  role: ApiAppRole
  isAuthorisedSchoolLead: boolean
  school: {
    id: string
    name: string
  }
  teacherProfile: PublicTeacherProfile | null
  createdAt: string
  updatedAt: string
}

export interface LoginResponse {
  token: string
  tokenType: 'Bearer'
  user: PublicUser
}

export interface MeResponse {
  user: PublicUser
}

export class ApiError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly details?: unknown

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuth?: boolean
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, headers: customHeaders, skipAuth = false, ...rest } = options
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${API_BASE_URL}${normalizedPath}`

  const headers = new Headers(customHeaders)
  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (!skipAuth) {
    const token = getAuthToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  let response: Response
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Unable to reach the Saarthi server. Please check your connection and try again.',
      0,
      'NETWORK_ERROR',
    )
  }

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await response.json().catch(() => null) : null

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Request failed with status ${response.status}`
    const code =
      (payload && typeof payload.code === 'string' && payload.code) || 'API_ERROR'
    throw new ApiError(message, response.status, code, payload?.details)
  }

  return payload as T
}

export async function loginWithEmailPassword(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const data = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  })
  setAuthToken(data.token)
  return data
}

export async function fetchCurrentUser(): Promise<PublicUser> {
  const data = await apiRequest<MeResponse>('/auth/me', {
    method: 'GET',
  })
  return data.user
}

export async function fetchOverview(): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>('/overview', { method: 'GET' })
}

export async function fetchStudents(limit = 100): Promise<{
  students: Record<string, unknown>[]
}> {
  return apiRequest<{ students: Record<string, unknown>[] }>(
    `/students?limit=${limit}`,
    { method: 'GET' },
  )
}

export async function fetchWelfareFollowUps(limit = 100): Promise<{
  followUps: Record<string, unknown>[]
}> {
  return apiRequest<{ followUps: Record<string, unknown>[] }>(
    `/welfare/follow-ups?limit=${limit}`,
    { method: 'GET' },
  )
}

export async function fetchTeachers(limit = 100): Promise<{
  teachers: Record<string, unknown>[]
}> {
  return apiRequest<{ teachers: Record<string, unknown>[] }>(
    `/teachers?limit=${limit}`,
    { method: 'GET' },
  )
}

export async function fetchSchoolTeacherAttendance(date: string): Promise<{
  entries: Record<string, unknown>[]
}> {
  return apiRequest<{ entries: Record<string, unknown>[] }>(
    `/teacher-attendance?date=${encodeURIComponent(date)}`,
    { method: 'GET' },
  )
}

export async function fetchExternalDuties(limit = 100): Promise<{
  activities: Record<string, unknown>[]
}> {
  return apiRequest<{ activities: Record<string, unknown>[] }>(
    `/external-duties?limit=${limit}`,
    { method: 'GET' },
  )
}

export async function fetchActivityReports(limit = 100): Promise<{
  reports: Record<string, unknown>[]
}> {
  return apiRequest<{ reports: Record<string, unknown>[] }>(
    `/activities?limit=${limit}`,
    { method: 'GET' },
  )
}

export async function fetchSchoolSettings(): Promise<{
  settings: {
    schoolName: string
    minimumStaffingHeadcount: number
    irregularAbsenceConsecutiveDays: number
    irregularAbsenceRollingDays: number
    irregularAbsenceRollingWindowDays: number
  }
}> {
  return apiRequest('/settings', { method: 'GET' })
}

export async function postStudentAttendance(payload: {
  date: string
  records: { studentId: string; status: string; isExisting?: boolean }[]
  isLeadOverride?: boolean
}): Promise<unknown> {
  return Promise.all(
    payload.records.map(async (r) => {
      const studentId = encodeURIComponent(r.studentId)
      const date = encodeURIComponent(payload.date)
      const status = r.status.toUpperCase()

      if (r.isExisting) {
        return apiRequest(`/students/${studentId}/attendance/${date}`, {
          method: 'PATCH',
          body: { status },
        })
      }

      try {
        return await apiRequest(`/students/${studentId}/attendance`, {
          method: 'POST',
          body: { date: payload.date, status },
        })
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          return apiRequest(`/students/${studentId}/attendance/${date}`, {
            method: 'PATCH',
            body: { status },
          })
        }
        throw err
      }
    }),
  )
}

export async function postDropout(
  studentId: string,
  payload: {
    dropoutDate: string
    reasonCategory: string
    verificationStatus: string
    notes?: string
  },
): Promise<unknown> {
  return apiRequest(`/students/${encodeURIComponent(studentId)}/dropouts`, {
    method: 'POST',
    body: {
      dropoutDate: payload.dropoutDate,
      reasonCategory: payload.reasonCategory.toUpperCase().replace(/-/g, '_'),
      verificationStatus: payload.verificationStatus.toUpperCase().replace(/-/g, '_'),
      notes: payload.notes,
    },
  })
}

export async function patchDropoutReason(
  studentId: string,
  dropoutId: string,
  payload: {
    reasonCategory: string
    verificationStatus: string
    notes?: string
  },
): Promise<unknown> {
  return apiRequest(
    `/students/${encodeURIComponent(studentId)}/dropouts/${encodeURIComponent(dropoutId)}`,
    {
      method: 'PATCH',
      body: {
        reasonCategory: payload.reasonCategory.toUpperCase().replace(/-/g, '_'),
        verificationStatus: payload.verificationStatus.toUpperCase().replace(/-/g, '_'),
        notes: payload.notes,
      },
    },
  )
}

export async function postFollowUp(
  studentId: string,
  payload: {
    promptedBy: string
    dropoutRecordId?: string
    date: string
    responsibleStaff: string
    actionTaken: string
    outcome: string
    notes?: string
  },
): Promise<unknown> {
  return apiRequest(`/students/${encodeURIComponent(studentId)}/follow-ups`, {
    method: 'POST',
    body: {
      promptedBy: payload.promptedBy.toUpperCase().replace(/-/g, '_'),
      dropoutRecordId: payload.dropoutRecordId,
      date: payload.date,
      responsibleStaff: payload.responsibleStaff,
      actionTaken: payload.actionTaken,
      outcome: payload.outcome.toUpperCase().replace(/-/g, '_'),
      notes: payload.notes,
    },
  })
}

export async function postReEnrolment(
  studentId: string,
  payload: { reEnrolmentDate: string; notes?: string },
): Promise<unknown> {
  return apiRequest(`/students/${encodeURIComponent(studentId)}/re-enrolments`, {
    method: 'POST',
    body: payload,
  })
}

export async function postTeacherAttendance(payload: {
  date: string
  records: { teacherId: string; status: string; isExisting?: boolean }[]
}): Promise<unknown> {
  return Promise.all(
    payload.records.map(async (r) => {
      const teacherId = encodeURIComponent(r.teacherId)
      const date = encodeURIComponent(payload.date)
      const status = r.status.toUpperCase().replace(/-/g, '_')

      if (r.isExisting) {
        return apiRequest(`/teachers/${teacherId}/attendance/${date}`, {
          method: 'PATCH',
          body: { status },
        })
      }

      try {
        return await apiRequest(`/teachers/${teacherId}/attendance`, {
          method: 'POST',
          body: { date: payload.date, status },
        })
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          return apiRequest(`/teachers/${teacherId}/attendance/${date}`, {
            method: 'PATCH',
            body: { status },
          })
        }
        throw err
      }
    }),
  )
}

export async function postTeacherLeave(
  teacherId: string,
  payload: {
    startDate: string
    endDate: string
    leaveType: string
    reason?: string
  },
): Promise<unknown> {
  return apiRequest(`/teachers/${encodeURIComponent(teacherId)}/leaves`, {
    method: 'POST',
    body: {
      startDate: payload.startDate,
      endDate: payload.endDate,
      leaveType: payload.leaveType.toUpperCase(),
      reason: payload.reason,
    },
  })
}

export async function postExternalDuty(payload: {
  title: string
  organisingInstitution: string
  purpose: string
  location: string
  startDate: string
  endDate: string
}): Promise<unknown> {
  return apiRequest('/external-duties', {
    method: 'POST',
    body: payload,
  })
}

export async function postExternalDutyAssignments(
  activityId: string,
  payload: {
    teacherIds: string[]
    staffingOverrideReason?: string
    conflictOverrideReason?: string
  },
): Promise<unknown> {
  return apiRequest(
    `/external-duties/${encodeURIComponent(activityId)}/assignments`,
    {
      method: 'POST',
      body: payload,
    },
  )
}

export async function patchSchoolSettings(payload: {
  schoolName?: string
  minimumStaffingHeadcount?: number
  irregularAbsenceConsecutiveDays?: number
  irregularAbsenceRollingDays?: number
  irregularAbsenceRollingWindowDays?: number
}): Promise<unknown> {
  return apiRequest('/settings', {
    method: 'PATCH',
    body: payload,
  })
}

export async function postStudent(payload: {
  studentCode: string
  name: string
  className: string
  section: string
  gender: 'M' | 'F' | 'OTHER'
  dob: string
  guardianName: string
  contactNumber: string
}): Promise<unknown> {
  return apiRequest('/students', {
    method: 'POST',
    body: payload,
  })
}

export async function patchStudent(
  studentId: string,
  payload: Partial<{
    studentCode: string
    name: string
    className: string
    section: string
    gender: 'M' | 'F' | 'OTHER'
    dob: string
    guardianName: string
    contactNumber: string
  }>,
): Promise<unknown> {
  return apiRequest(`/students/${encodeURIComponent(studentId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export async function postTeacher(payload: {
  name: string
  email: string
  password: string
  teacherCode: string
  subjects: string[]
  assignedClasses?: string[]
  contactNumber: string
  isAuthorisedSchoolLead?: boolean
}): Promise<unknown> {
  return apiRequest('/teachers', {
    method: 'POST',
    body: payload,
  })
}

export async function patchTeacher(
  teacherId: string,
  payload: Partial<{
    name: string
    email: string
    password: string
    teacherCode: string
    subjects: string[]
    assignedClasses: string[]
    contactNumber: string
    isAuthorisedSchoolLead: boolean
    isActive: boolean
  }>,
): Promise<unknown> {
  return apiRequest(`/teachers/${encodeURIComponent(teacherId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export async function patchTeacherAssignedClasses(
  teacherId: string,
  assignedClasses: string[],
): Promise<unknown> {
  return apiRequest(
    `/teachers/${encodeURIComponent(teacherId)}/assigned-classes`,
    {
      method: 'PATCH',
      body: { assignedClasses },
    },
  )
}

export async function patchTeacherLeadStatus(
  teacherId: string,
  isAuthorisedSchoolLead: boolean,
): Promise<unknown> {
  return apiRequest(
    `/teachers/${encodeURIComponent(teacherId)}/lead-status`,
    {
      method: 'PATCH',
      body: { isAuthorisedSchoolLead },
    },
  )
}

export async function postActivityReport(payload: {
  title: string
  description: string
  date: string
  category: string
  details?: string
  schoolId?: string
}): Promise<unknown> {
  return apiRequest('/activities', {
    method: 'POST',
    body: payload,
  })
}

export async function patchActivityReport(
  id: string,
  payload: Partial<{
    title: string
    description: string
    date: string
    category: string
    details: string
    status: string
    reviewNotes: string
  }>,
): Promise<unknown> {
  return apiRequest(`/activities/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export async function postActivityReportReview(
  id: string,
  payload: {
    status: string
    reviewNotes?: string
  },
): Promise<unknown> {
  return apiRequest(`/activities/${encodeURIComponent(id)}/review`, {
    method: 'POST',
    body: payload,
  })
}

export async function postExternalDutyPublish(id: string): Promise<unknown> {
  return apiRequest(`/external-duties/${encodeURIComponent(id)}/publish`, {
    method: 'POST',
  })
}

export async function postExternalDutyCancel(id: string): Promise<unknown> {
  return apiRequest(`/external-duties/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
  })
}

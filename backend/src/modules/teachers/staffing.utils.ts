import type {
  Prisma,
  TeacherAttendanceStatus,
} from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { formatDateOnly, parseDateOnly } from '../../utils/dates.js'

export interface StaffingContext {
  schoolId: string
  schoolName: string
  minimumStaffingHeadcount: number
  activeTeacherIds: Set<string>
  attendanceEntries: Array<{
    teacherId: string
    date: string
    status: TeacherAttendanceStatus
  }>
  leaves: Array<{
    teacherId: string
    startDate: string
    endDate: string
  }>
  confirmedActivities: Array<{
    id: string
    startDate: string
    endDate: string
    teacherIds: string[]
  }>
}

export interface PreviewAssignment {
  startDate: string
  endDate: string
  teacherIds: string[]
}

export interface StaffingCalculation {
  date: string
  totalTeachers: number
  presentOnSite: number
  onExternalDuty: number
  onLeave: number
  absent: number
  minimumStaffingHeadcount: number
  isStaffingWarningTriggered: boolean
  deficitCount: number
}

export async function loadStaffingContext(
  schoolId: string,
  fromDate: string,
  toDate: string,
  db: Prisma.TransactionClient = prisma,
): Promise<StaffingContext> {
  const from = parseDateOnly(fromDate)
  const to = parseDateOnly(toDate)

  const school = await db.school.findUnique({
    where: { id: schoolId },
    select: { id: true, name: true, minimumStaffingHeadcount: true },
  })
  if (!school) {
    throw new Error('School not found')
  }

  const teachers = await db.teacherProfile.findMany({
    where: {
      schoolId,
      user: { isActive: true },
    },
    select: { id: true },
  })

  const attendanceEntries = await db.teacherAttendanceEntry.findMany({
    where: {
      schoolId,
      date: { gte: from, lte: to },
    },
    select: { teacherId: true, date: true, status: true },
  })

  const leaves = await db.leaveRecord.findMany({
    where: {
      schoolId,
      startDate: { lte: to },
      endDate: { gte: from },
    },
    select: { teacherId: true, startDate: true, endDate: true },
  })

  const confirmedActivities = await db.externalActivity.findMany({
    where: {
      schoolId,
      status: 'CONFIRMED',
      startDate: { lte: to },
      endDate: { gte: from },
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      assignments: {
        where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
        select: { teacherId: true },
      },
    },
  })

  return {
    schoolId: school.id,
    schoolName: school.name,
    minimumStaffingHeadcount: school.minimumStaffingHeadcount,
    activeTeacherIds: new Set(teachers.map((teacher) => teacher.id)),
    attendanceEntries: attendanceEntries.map((entry) => ({
      teacherId: entry.teacherId,
      date: formatDateOnly(entry.date),
      status: entry.status,
    })),
    leaves: leaves.map((leave) => ({
      teacherId: leave.teacherId,
      startDate: formatDateOnly(leave.startDate),
      endDate: formatDateOnly(leave.endDate),
    })),
    confirmedActivities: confirmedActivities.map((activity) => ({
      id: activity.id,
      startDate: formatDateOnly(activity.startDate),
      endDate: formatDateOnly(activity.endDate),
      teacherIds: activity.assignments.map((assignment) => assignment.teacherId),
    })),
  }
}

export function calculateStaffingForDate(
  context: StaffingContext,
  date: string,
  preview?: PreviewAssignment,
): StaffingCalculation {
  const activeTeacherIds = context.activeTeacherIds
  const externalDuty = new Set<string>()
  const onLeave = new Set<string>()
  const absent = new Set<string>()

  for (const entry of context.attendanceEntries) {
    if (entry.date !== date || !activeTeacherIds.has(entry.teacherId)) continue
    if (entry.status === 'EXTERNAL_DUTY') externalDuty.add(entry.teacherId)
    else if (entry.status === 'ON_LEAVE') onLeave.add(entry.teacherId)
    else if (entry.status === 'ABSENT') absent.add(entry.teacherId)
  }

  for (const activity of context.confirmedActivities) {
    if (activity.startDate <= date && activity.endDate >= date) {
      for (const teacherId of activity.teacherIds) {
        if (activeTeacherIds.has(teacherId)) externalDuty.add(teacherId)
      }
    }
  }

  if (
    preview &&
    preview.startDate <= date &&
    preview.endDate >= date
  ) {
    for (const teacherId of preview.teacherIds) {
      if (activeTeacherIds.has(teacherId)) externalDuty.add(teacherId)
    }
  }

  for (const leave of context.leaves) {
    if (
      leave.teacherId &&
      leave.startDate <= date &&
      leave.endDate >= date &&
      activeTeacherIds.has(leave.teacherId)
    ) {
      onLeave.add(leave.teacherId)
    }
  }

  // Apply precedence so a teacher is never double-counted as both on duty and on leave/absent.
  for (const teacherId of externalDuty) {
    onLeave.delete(teacherId)
    absent.delete(teacherId)
  }
  for (const teacherId of onLeave) {
    absent.delete(teacherId)
  }

  const totalTeachers = activeTeacherIds.size
  const onExternalDuty = externalDuty.size
  const leaveCount = onLeave.size
  const absentCount = absent.size
  const presentOnSite = Math.max(0, totalTeachers - onExternalDuty - leaveCount - absentCount)
  const threshold = context.minimumStaffingHeadcount
  const deficitCount = Math.max(0, threshold - presentOnSite)

  return {
    date,
    totalTeachers,
    presentOnSite,
    onExternalDuty,
    onLeave: leaveCount,
    absent: absentCount,
    minimumStaffingHeadcount: threshold,
    isStaffingWarningTriggered: presentOnSite < threshold,
    deficitCount,
  }
}

export type TeacherAvailabilityStatus =
  | 'present'
  | 'external-duty'
  | 'on-leave'
  | 'absent'
  | 'other'

export function getTeacherStatusFromContext(
  context: StaffingContext,
  teacherId: string,
  date: string,
): TeacherAvailabilityStatus {
  const attendance = context.attendanceEntries.find(
    (entry) => entry.teacherId === teacherId && entry.date === date,
  )

  if (attendance?.status === 'EXTERNAL_DUTY') return 'external-duty'

  const onConfirmedActivity = context.confirmedActivities.some(
    (activity) =>
      activity.startDate <= date &&
      activity.endDate >= date &&
      activity.teacherIds.includes(teacherId),
  )
  if (onConfirmedActivity) return 'external-duty'

  if (attendance?.status === 'ON_LEAVE') return 'on-leave'

  const onLeave = context.leaves.some(
    (leave) =>
      leave.teacherId === teacherId &&
      leave.startDate <= date &&
      leave.endDate >= date,
  )
  if (onLeave) return 'on-leave'

  if (attendance?.status === 'ABSENT') return 'absent'
  if (attendance?.status === 'OTHER') return 'other'
  return 'present'
}

export function getStaffingWarningDates(
  context: StaffingContext,
  startDate: string,
  endDate: string,
  preview?: PreviewAssignment,
): StaffingCalculation[] {
  const warnings: StaffingCalculation[] = []
  let current = startDate
  let guard = 0
  while (current <= endDate && guard < 366) {
    const calculation = calculateStaffingForDate(context, current, preview)
    if (calculation.isStaffingWarningTriggered) warnings.push(calculation)
    const next = parseDateOnly(current)
    next.setUTCDate(next.getUTCDate() + 1)
    current = formatDateOnly(next)
    guard += 1
  }
  return warnings
}

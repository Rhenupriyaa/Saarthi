import { prisma } from '../../lib/prisma.js'
import type { AuthenticatedUser } from '../../types/auth.js'
import { getLocalTodayDateOnly, parseDateOnly } from '../../utils/dates.js'

export async function getOverview(user: AuthenticatedUser) {
  const schoolId = user.school.id
  const today = getLocalTodayDateOnly()

  const [
    totalStudents,
    enrolledStudents,
    droppedOutStudents,
    graduatedStudents,
    totalTeachers,
    attendanceGroups,
    confirmedActivities,
    upcomingConfirmedActivities,
    totalActivityReports,
  ] = await Promise.all([
    prisma.student.count({ where: { schoolId } }),
    prisma.student.count({ where: { schoolId, enrolmentStatus: 'ENROLLED' } }),
    prisma.student.count({ where: { schoolId, enrolmentStatus: 'DROPPED_OUT' } }),
    prisma.student.count({ where: { schoolId, enrolmentStatus: 'GRADUATED' } }),
    prisma.teacherProfile.count({
      where: { schoolId, user: { isActive: true } },
    }),
    prisma.studentAttendanceEntry.groupBy({
      by: ['status'],
      where: { schoolId },
      _count: { _all: true },
    }),
    prisma.externalActivity.count({
      where: { schoolId, status: 'CONFIRMED' },
    }),
    prisma.externalActivity.count({
      where: {
        schoolId,
        status: 'CONFIRMED',
        endDate: { gte: parseDateOnly(today) },
      },
    }),
    prisma.activityReport.count({ where: { schoolId } }),
  ])

  let recordedAttendance = 0
  let presentOrLate = 0
  for (const group of attendanceGroups) {
    const count = group._count._all
    recordedAttendance += count
    if (group.status === 'PRESENT' || group.status === 'LATE') {
      presentOrLate += count
    }
  }

  const studentAttendanceRate =
    recordedAttendance > 0
      ? Math.round((presentOrLate / recordedAttendance) * 10_000) / 100
      : null
  const retentionRate =
    totalStudents > 0
      ? Math.round((enrolledStudents / totalStudents) * 10_000) / 100
      : null

  // Strictly aggregate metrics only: no student-level records, no teacher/leave/staffing details.
  const overview = {
    totalStudents,
    enrolledStudents,
    droppedOutStudents,
    graduatedStudents,
    retentionRate,
    generalAttendanceRate: studentAttendanceRate,
    studentAttendanceRate,
    totalTeachers,
    confirmedExternalActivities: confirmedActivities,
    upcomingConfirmedActivities,
    totalActivityReports,
  }

  return {
    schoolId,
    schoolName: user.school.name,
    ...overview,
    overview,
  }
}

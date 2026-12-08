// Saarthi Teacher Personal Attendance & Assigned Duties Profile View (T040)
// Cites: spec.md FR-003, FR-071, FR-080, FR-110, US5
// Displays a teacher's personal attendance history, leave records, and confirmed external duties.
// Strictly enforces FR-003: non-lead teachers may only view their own personal attendance details;
// Educational Volunteers are strictly blocked from personal teacher attendance/leave details.

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { TeacherAttendanceStatus } from '@/types/teacher'
import { resolveTeacherForUser } from '@/lib/calculations'
import { AccessDenied } from '@/components/common/AccessDenied'
import { LeaveDialog } from '@/components/teachers/LeaveDialog'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabList, TabTrigger, TabPanel } from '@/components/ui/tabs'
import {
  ArrowLeft,
  CalendarCheck,
  Briefcase,
  Mail,
  Phone,
  ShieldCheck,
  Calendar,
  MapPin,
  Building2,
  Clock,
  AlertTriangle,
} from 'lucide-react'
import { cn } from 'cn'

export interface TeacherProfileProps {
  teacherId: string
  onBack: () => void
  className?: string
}

const ATTENDANCE_LABELS: Record<TeacherAttendanceStatus, string> = {
  present: 'Present',
  'external-duty': 'External Duty',
  'on-leave': 'On Leave',
  absent: 'Absent',
  other: 'Other',
}

export function TeacherProfile({ teacherId, onBack, className }: TeacherProfileProps) {
  const {
    currentUser,
    teachers,
    teacherAttendance,
    leaves,
    activities,
    assignments,
  } = useSaarthi()

  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  const ownTeacher = useMemo(
    () => resolveTeacherForUser(currentUser, teachers),
    [currentUser, teachers],
  )

  const teacher = useMemo(
    () => teachers.find((t) => t.id === teacherId) ?? null,
    [teachers, teacherId],
  )

  // FR-003 & FR-004 enforcement
  const isAuthorised = useMemo(() => {
    if (isVolunteer) return false
    if (!teacher) return false
    if (isLead) return true
    return ownTeacher?.id === teacher.id
  }, [isVolunteer, teacher, isLead, ownTeacher])

  // Chronological attendance entries for this teacher (most recent first)
  const attendanceHistory = useMemo(() => {
    if (!teacher) return []
    return Object.values(teacherAttendance)
      .flat()
      .filter((entry) => entry.teacherId === teacher.id)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [teacher, teacherAttendance])

  // Leave records for this teacher (most recent first)
  const teacherLeaves = useMemo(() => {
    if (!teacher) return []
    return leaves
      .filter((l) => l.teacherId === teacher.id)
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
  }, [teacher, leaves])

  // Assigned external duties for this teacher
  const assignedDuties = useMemo(() => {
    if (!teacher) return []
    const activityMap = new Map(activities.map((a) => [a.id, a]))
    const fromAssignments = assignments
      .filter((asg) => asg.teacherId === teacher.id)
      .map((asg) => ({
        assignment: asg,
        activity: activityMap.get(asg.activityId),
      }))
      .filter((item): item is { assignment: typeof item.assignment; activity: NonNullable<typeof item.activity> } =>
        Boolean(item.activity),
      )

    // Include activities listing teacherId in assignedTeacherIds even if no separate assignment row exists
    const assignedIds = new Set(fromAssignments.map((item) => item.activity.id))
    const extras = activities
      .filter((act) => act.assignedTeacherIds.includes(teacher.id) && !assignedIds.has(act.id))
      .map((activity) => ({ assignment: null, activity }))

    return [...fromAssignments, ...extras].sort((a, b) =>
      b.activity.startDate.localeCompare(a.activity.startDate),
    )
  }, [teacher, activities, assignments])

  if (isVolunteer) {
    return (
      <AccessDenied
        title="Teacher Personal Details Restricted"
        message="Educational Volunteers do not have access to individual teachers' personal attendance history or leave records (FR-004)."
        onReturnHome={onBack}
      />
    )
  }

  if (!teacher || !isAuthorised) {
    return (
      <AccessDenied
        title="Personal Attendance Restricted"
        message="Teachers may only view their own personal attendance and leave records. Access to other teachers' personal attendance details requires Authorised School Lead permissions (FR-003)."
        onReturnHome={onBack}
      />
    )
  }

  const presentCount = attendanceHistory.filter((a) => a.status === 'present').length
  const dutyCount = assignedDuties.length
  const leaveCount = teacherLeaves.length

  const renderAttendanceBadge = (status: TeacherAttendanceStatus) => {
    switch (status) {
      case 'present':
        return <Badge variant="success">{ATTENDANCE_LABELS[status]}</Badge>
      case 'external-duty':
        return <Badge variant="info">{ATTENDANCE_LABELS[status]}</Badge>
      case 'on-leave':
        return <Badge variant="warning">{ATTENDANCE_LABELS[status]}</Badge>
      case 'absent':
        return <Badge variant="risk">{ATTENDANCE_LABELS[status]}</Badge>
      default:
        return <Badge variant="muted">{ATTENDANCE_LABELS[status]}</Badge>
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Back Navigation & Action ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBack}
          className="w-fit flex items-center gap-1.5"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Teacher Directory</span>
        </Button>

        {(isLead || ownTeacher?.id === teacher.id) && (
          <Button
            type="button"
            size="sm"
            onClick={() => setIsLeaveDialogOpen(true)}
            className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white w-fit flex items-center gap-1.5"
          >
            <CalendarCheck className="size-4" aria-hidden="true" />
            <span>Log Leave</span>
          </Button>
        )}
      </div>

      {/* ─── Teacher Header Summary Card ─── */}
      <Card className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[var(--color-text)]">{teacher.name}</h1>
              <Badge variant="muted" className="font-mono text-xs">
                {teacher.teacherId}
              </Badge>
              {teacher.isSchoolLead && (
                <Badge variant="outline" className="flex items-center gap-1 text-xs">
                  <ShieldCheck className="size-3" aria-hidden="true" />
                  <span>Authorised School Lead</span>
                </Badge>
              )}
              {ownTeacher?.id === teacher.id && (
                <Badge variant="default" className="text-xs">
                  Your Record
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
              <span className="flex items-center gap-1">
                <Mail className="size-3.5" aria-hidden="true" />
                {teacher.email}
              </span>
              <span className="flex items-center gap-1">
                <Phone className="size-3.5" aria-hidden="true" />
                {teacher.contactNumber}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--color-muted)]">Subjects:</span>
              {teacher.subjects.map((subj) => (
                <Badge key={subj} variant="muted" className="text-[11px] py-0">
                  {subj}
                </Badge>
              ))}
              <span className="text-[var(--color-muted)] ml-2">
                Classes: <strong className="text-[var(--color-text)]">{teacher.assignedClasses.join(', ')}</strong>
              </span>
            </div>
          </div>

          {/* Summary Counts */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-center">
              <div className="text-[11px] text-[var(--color-muted)]">Days Present</div>
              <div className="text-lg font-bold text-[var(--color-success)]">{presentCount}</div>
            </div>
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-center">
              <div className="text-[11px] text-[var(--color-muted)]">Leave Records</div>
              <div className="text-lg font-bold text-[var(--color-text)]">{leaveCount}</div>
            </div>
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-center">
              <div className="text-[11px] text-[var(--color-muted)]">Assigned Duties</div>
              <div className="text-lg font-bold text-[var(--color-primary)]">{dutyCount}</div>
            </div>
          </div>
        </div>
      </Card>

      {/* ─── Tabbed Personal Attendance & Assigned Duties ─── */}
      <Tabs defaultTab="attendance">
        <TabList>
          <TabTrigger tabId="attendance" className="flex items-center gap-1.5">
            <CalendarCheck className="size-4" aria-hidden="true" />
            <span>Personal Attendance & Leave ({attendanceHistory.length + teacherLeaves.length})</span>
          </TabTrigger>
          <TabTrigger tabId="duties" className="flex items-center gap-1.5">
            <Briefcase className="size-4" aria-hidden="true" />
            <span>Assigned External Duties ({assignedDuties.length})</span>
          </TabTrigger>
        </TabList>

        <TabPanel tabId="attendance" className="space-y-6">
          {/* Leave Records */}
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[var(--color-text)] mb-3 flex items-center gap-2">
              <Clock className="size-4 text-[var(--color-accent)]" aria-hidden="true" />
              <span>Approved Leave Records ({teacherLeaves.length})</span>
            </h2>
            {teacherLeaves.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--color-muted)]">
                No leave records logged for {teacher.name}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {teacherLeaves.map((leave) => (
                  <div
                    key={leave.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--color-text)]">
                          {leave.startDate} to {leave.endDate}
                        </span>
                        <Badge variant="warning" className="capitalize text-[11px]">
                          {leave.leaveType} leave
                        </Badge>
                      </div>
                      {leave.reason && (
                        <p className="text-[var(--color-muted)]">{leave.reason}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Daily Attendance History */}
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[var(--color-text)] mb-3 flex items-center gap-2">
              <CalendarCheck className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>Daily Attendance Log ({attendanceHistory.length})</span>
            </h2>
            {attendanceHistory.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--color-muted)]">
                No daily attendance entries recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--color-border)]">
                {attendanceHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-[var(--color-text)]">
                        {entry.date}
                      </span>
                      {renderAttendanceBadge(entry.status)}
                    </div>
                    <span className="text-xs text-[var(--color-muted)]">
                      Recorded by {entry.recordedBy}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabPanel>

        <TabPanel tabId="duties" className="space-y-4">
          {assignedDuties.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--color-muted)]">
              No confirmed external duty assignments for {teacher.name}.
            </Card>
          ) : (
            assignedDuties.map(({ assignment, activity }) => (
              <Card key={activity.id} className="p-5 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-[var(--color-text)]">{activity.title}</h3>
                  <Badge
                    variant={activity.status === 'confirmed' ? 'success' : 'muted'}
                    className="capitalize text-xs"
                  >
                    {activity.status}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
                  <span className="flex items-center gap-1 font-medium text-[var(--color-text)]">
                    <Building2 className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                    {activity.organisingInstitution}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {activity.startDate === activity.endDate
                      ? activity.startDate
                      : `${activity.startDate} to ${activity.endDate}`}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {activity.location}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[var(--color-text)]">{activity.purpose}</p>

                {assignment && (
                  <div className="pt-2 border-t border-[var(--color-border)] text-xs space-y-1">
                    <div className="text-[var(--color-muted)]">
                      Confirmed by <strong className="text-[var(--color-text)]">{assignment.confirmedBy}</strong> on{' '}
                      {assignment.confirmedAt.slice(0, 10)}
                    </div>
                    {assignment.hasStaffingWarningOverride && assignment.staffingOverrideReason && (
                      <div className="flex items-start gap-1.5 text-[var(--color-error)]">
                        <AlertTriangle className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>Staffing Override Note:</strong> {assignment.staffingOverrideReason}
                        </span>
                      </div>
                    )}
                    {assignment.hasConflictOverride && assignment.conflictOverrideReason && (
                      <div className="flex items-start gap-1.5 text-[var(--color-text)]">
                        <AlertTriangle className="size-3.5 text-[var(--color-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>Conflict Override Note:</strong> {assignment.conflictOverrideReason}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ))
          )}
        </TabPanel>
      </Tabs>

      {/* Leave Logging Modal */}
      <LeaveDialog
        teacher={teacher}
        isOpen={isLeaveDialogOpen}
        onClose={() => setIsLeaveDialogOpen(false)}
      />
    </div>
  )
}

// Saarthi Unified Overview Dashboard (T042)
// Cites: spec.md FR-122, FR-131, SC-002, Constitution Principle II & VIII
// Displays on-site teacher headcount meter, irregular attendance alert feed, active dropouts,
// and upcoming activities. Delegates to VolunteerOverview when current user is a volunteer.

import { useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import {
  calculateStudentAbsenceAlert,
  calculateTeacherAvailability,
  getChronologicallyLatestDropout,
  getTodayDateString,
} from '@/lib/calculations'
import { VolunteerOverview } from '@/components/dashboard/VolunteerOverview'
import { StaffingMeter } from '@/components/teachers/StaffingMeter'
import { IrregularAttendanceBadge } from '@/components/students/IrregularAttendanceBadge'
import { DROPOUT_REASONS } from '@/components/students/DropoutDialog'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  GraduationCap,
  ClipboardCheck,
  Users,
  AlertTriangle,
  UserX,
  Briefcase,
  Calendar,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { cn } from 'cn'

export interface OverviewDashboardProps {
  onNavigate: (route: string) => void
  onSelectStudent?: (studentId: string) => void
  className?: string
}

export function OverviewDashboard({
  onNavigate,
  onSelectStudent,
  className,
}: OverviewDashboardProps) {
  const todayStr = getTodayDateString()
  const {
    currentUser,
    students,
    studentAttendance,
    teachers,
    teacherAttendance,
    leaves,
    activities,
    assignments,
    settings,
  } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Strictly scoped student dataset for teachers vs school leads
  const accessibleStudents = useMemo(() => {
    if (isVolunteer) return []
    if (!isLead && currentUser.assignedClasses.length > 0) {
      return students.filter((s) =>
        currentUser.assignedClasses.includes(`${s.class}-${s.section}`),
      )
    }
    return students
  }, [isVolunteer, isLead, currentUser.assignedClasses, students])

  const enrolledCount = useMemo(
    () => accessibleStudents.filter((s) => s.enrolmentStatus === 'enrolled').length,
    [accessibleStudents],
  )

  const activeDropouts = useMemo(
    () => accessibleStudents.filter((s) => s.enrolmentStatus === 'dropped-out'),
    [accessibleStudents],
  )

  // Irregular attendance alerts feed (never infers dropout; prompts follow-up)
  const irregularAlertStudents = useMemo(() => {
    if (isVolunteer) return []
    const allEntries = Object.values(studentAttendance).flat()
    return accessibleStudents
      .filter((s) => s.enrolmentStatus === 'enrolled')
      .map((student) => ({
        student,
        alert: calculateStudentAbsenceAlert(student.id, allEntries, settings),
      }))
      .filter((item) => item.alert.hasAlert)
  }, [isVolunteer, accessibleStudents, studentAttendance, settings])

  // Today's student attendance summary derived from SaarthiContext
  const todayStudentSummary = useMemo(() => {
    if (isVolunteer) return { marked: 0, present: 0, rate: 0 }
    const accessibleIds = new Set(accessibleStudents.map((s) => s.id))
    const todayEntries = (studentAttendance[todayStr] || []).filter((e) =>
      accessibleIds.has(e.studentId),
    )
    const marked = todayEntries.length
    const present = todayEntries.filter(
      (e) => e.status === 'present' || e.status === 'late',
    ).length
    const rate = marked > 0 ? Math.round((present / marked) * 100) : 0
    return { marked, present, rate }
  }, [isVolunteer, accessibleStudents, studentAttendance, todayStr])

  // Today's on-site teacher availability calculation
  const teacherAvailability = useMemo(() => {
    const confirmedDatesMap = new Map<string, { startDate: string; endDate: string }>()
    for (const act of activities) {
      if (act.status === 'confirmed') {
        confirmedDatesMap.set(act.id, { startDate: act.startDate, endDate: act.endDate })
      }
    }
    return calculateTeacherAvailability(
      todayStr,
      teachers.length,
      teacherAttendance[todayStr] || [],
      leaves,
      assignments,
      confirmedDatesMap,
      settings,
    )
  }, [todayStr, activities, teachers.length, teacherAttendance, leaves, assignments, settings])

  // Upcoming external activities (confirmed first, plus submitted count for leads)
  const upcomingActivities = useMemo(() => {
    return [...activities]
      .filter((a) => a.status !== 'cancelled')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
  }, [activities])

  const submittedCount = useMemo(
    () => activities.filter((a) => a.status === 'submitted').length,
    [activities],
  )

  // Strict privacy delegation: Volunteers only ever render VolunteerOverview
  if (isVolunteer) {
    return <VolunteerOverview onNavigate={onNavigate} className={className} />
  }

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Welcome Banner & Quick Actions ─── */}
      <Card className="border-[var(--color-primary)]/20 bg-linear-to-r from-[var(--color-primary-light)]/60 to-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="text-xs flex items-center gap-1">
                {isLead && <ShieldCheck className="size-3.5" aria-hidden="true" />}
                <span>{isLead ? 'Authorised School Lead' : 'Class Teacher Workspace'}</span>
              </Badge>
              <span className="text-xs text-[var(--color-muted)]">
                Today: {todayStr}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-primary-dark)]">
              Welcome back, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--color-text)] max-w-2xl">
              {isLead
                ? `School-wide oversight for ${settings.schoolName}. Monitor student attendance alerts, dropout follow-ups, and daily faculty staffing.`
                : `Active at ${settings.schoolName} for assigned classes (${currentUser.assignedClasses.join(', ') || 'All'}).`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => onNavigate('student-attendance')}
              className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5"
            >
              <ClipboardCheck className="size-4" aria-hidden="true" />
              <span>Mark Attendance</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigate('students')}
              className="text-xs sm:text-sm font-medium flex items-center gap-1.5"
            >
              <Users className="size-4" aria-hidden="true" />
              <span>Student Directory</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* ─── Key Metrics Grid (FR-131, SC-002) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex flex-col justify-between border-l-4 border-l-[var(--color-primary)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Enrolled Students
            </span>
            <GraduationCap className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">{enrolledCount}</span>
            <span className="text-xs text-[var(--color-muted)]">
              {todayStudentSummary.marked > 0
                ? `${todayStudentSummary.present}/${todayStudentSummary.marked} present today (${todayStudentSummary.rate}%)`
                : isLead
                  ? 'school-wide'
                  : 'assigned classes'}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between border-l-4 border-l-[var(--color-accent)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Irregular Attendance Alerts
            </span>
            <AlertTriangle className="size-5 text-[var(--color-accent)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {irregularAlertStudents.length}
            </span>
            <span className="text-xs text-[var(--color-muted)]">students needing follow-up</span>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between border-l-4 border-l-[var(--color-error)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Active Dropouts
            </span>
            <UserX className="size-5 text-[var(--color-error)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {activeDropouts.length}
            </span>
            <span className="text-xs text-[var(--color-muted)]">cases tracked</span>
          </div>
        </Card>

        <Card
          className={cn(
            'p-4 flex flex-col justify-between border-l-4',
            teacherAvailability.isStaffingWarningTriggered
              ? 'border-l-[var(--color-error)]'
              : 'border-l-[var(--color-success)]',
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              On-Site Teachers Today
            </span>
            <Users
              className={cn(
                'size-5',
                teacherAvailability.isStaffingWarningTriggered
                  ? 'text-[var(--color-error)]'
                  : 'text-[var(--color-success)]',
              )}
              aria-hidden="true"
            />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {teacherAvailability.presentOnSite} / {teacherAvailability.totalTeachers}
            </span>
            <span className="text-xs text-[var(--color-muted)]">
              Min threshold: {settings.minimumStaffingHeadcount}
            </span>
          </div>
        </Card>
      </div>

      {/* ─── Teacher Headcount Meter & Irregular Attendance Feed ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* On-Site Staffing Meter (FR-122) */}
        <div className="flex flex-col gap-3">
          <StaffingMeter date={todayStr} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate('teacher-attendance')}
              className="text-xs flex items-center gap-1.5"
            >
              <span>Open Teacher Attendance</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate('external-duties')}
              className="text-xs flex items-center gap-1.5"
            >
              <span>External Duties ({submittedCount} submitted)</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Irregular Attendance Alert Feed */}
        <Card className="p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                <AlertTriangle className="size-4 text-[var(--color-accent)]" aria-hidden="true" />
                <span>Irregular Attendance Alerts</span>
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Prompts staff follow-up only; students remain enrolled unless a dropout is explicitly recorded.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate('follow-ups')}
              className="text-xs shrink-0"
            >
              Follow-up Queue
            </Button>
          </div>

          {irregularAlertStudents.length === 0 ? (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs text-[var(--color-muted)] text-center">
              No enrolled students currently meet the irregular attendance alert threshold.
            </div>
          ) : (
            <div className="space-y-2.5">
              {irregularAlertStudents.slice(0, 5).map(({ student }) => (
                <div
                  key={student.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--color-text)]">
                        {student.name}
                      </span>
                      <span className="text-xs text-[var(--color-muted)]">
                        Class {student.class}-{student.section}
                      </span>
                    </div>
                    <IrregularAttendanceBadge studentId={student.id} showCounts />
                  </div>
                  {onSelectStudent ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectStudent(student.id)}
                      className="text-xs h-8 shrink-0"
                    >
                      Open Profile
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onNavigate('students')}
                      className="text-xs h-8 shrink-0"
                    >
                      Directory
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* ─── Active Dropouts & Upcoming External Activities ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Active Dropouts */}
        <Card className="p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                <UserX className="size-4 text-[var(--color-error)]" aria-hidden="true" />
                <span>Active Dropout Cases ({activeDropouts.length})</span>
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Students currently out of school requiring follow-up and re-enrolment support.
              </p>
            </div>
            {isLead && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigate('dropouts')}
                className="text-xs shrink-0"
              >
                Manage
              </Button>
            )}
          </div>

          {activeDropouts.length === 0 ? (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs text-[var(--color-muted)] text-center">
              Zero active dropout cases in your current scope.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeDropouts.slice(0, 5).map((student) => {
                const latestDropout = getChronologicallyLatestDropout(student.dropouts)
                const reasonLabel = latestDropout
                  ? DROPOUT_REASONS.find((r) => r.value === latestDropout.reasonCategory)?.label ||
                    latestDropout.reasonCategory
                  : 'Recorded dropout'

                return (
                  <div
                    key={student.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--color-text)]">
                          {student.name}
                        </span>
                        <Badge variant="risk" className="text-[10px] py-0">
                          Dropped Out
                        </Badge>
                      </div>
                      <p className="text-xs text-[var(--color-muted)]">
                        Class {student.class}-{student.section}
                        {latestDropout ? ` • ${latestDropout.dropoutDate} • ${reasonLabel}` : ''}
                      </p>
                    </div>
                    {onSelectStudent && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectStudent(student.id)}
                        className="text-xs h-8 shrink-0"
                      >
                        View Timeline
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        {/* Upcoming External Activities */}
        <Card className="p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                <Briefcase className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>Upcoming External Activities</span>
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Confirmed duties and submitted NGO proposals awaiting confirmation.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate('calendar')}
              className="text-xs shrink-0"
            >
              Calendar
            </Button>
          </div>

          {upcomingActivities.length === 0 ? (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs text-[var(--color-muted)] text-center">
              No upcoming external activities logged.
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingActivities.slice(0, 4).map((act) => (
                <div
                  key={act.id}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-text)] truncate">
                      {act.title}
                    </span>
                    <Badge
                      variant={act.status === 'confirmed' ? 'success' : 'warning'}
                      className="text-[11px] shrink-0 capitalize"
                    >
                      {act.status === 'submitted' && <Clock className="size-3 mr-1" aria-hidden="true" />}
                      {act.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3" aria-hidden="true" />
                      {act.startDate === act.endDate
                        ? act.startDate
                        : `${act.startDate} to ${act.endDate}`}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" aria-hidden="true" />
                      {act.location}
                    </span>
                    <span>
                      {act.status === 'confirmed'
                        ? `${act.assignedTeacherIds.length} teacher(s) assigned`
                        : 'Pending lead review'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

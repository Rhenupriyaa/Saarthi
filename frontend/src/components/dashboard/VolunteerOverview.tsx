// Saarthi Volunteer Aggregate Overview Dashboard (T043)
// Cites: spec.md FR-004, FR-131, SC-007, Constitution Principle VIII
// Strictly displays school-wide aggregate metrics and external activity coordination ONLY.
// Zero individual student names, IDs, profiles, alerts, or records are accessed or rendered.

import { useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { calculateTeacherAvailability, getTodayDateString } from '@/lib/calculations'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  GraduationCap,
  TrendingUp,
  Briefcase,
  Users,
  HeartHandshake,
  Calendar,
  MapPin,
  Building2,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { cn } from 'cn'

export interface VolunteerOverviewProps {
  onNavigate: (route: string) => void
  className?: string
}

export function VolunteerOverview({ onNavigate, className }: VolunteerOverviewProps) {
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

  // Aggregate-only student body totals (zero PII, zero names/IDs)
  const totalEnrolledStudents = useMemo(
    () => students.filter((s) => s.enrolmentStatus === 'enrolled').length,
    [students],
  )

  const overallAttendancePercent = useMemo(() => {
    const entries = Object.values(studentAttendance).flat()
    if (entries.length === 0) return 100
    const presentOrLate = entries.filter(
      (e) => e.status === 'present' || e.status === 'late',
    ).length
    return Math.round((presentOrLate / entries.length) * 100)
  }, [studentAttendance])

  // Confirmed and submitted activity aggregates
  const confirmedActivities = useMemo(
    () =>
      activities
        .filter((a) => a.status === 'confirmed')
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [activities],
  )

  const submittedCount = useMemo(
    () => activities.filter((a) => a.status === 'submitted').length,
    [activities],
  )

  // Aggregate on-site faculty headcount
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

  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers])

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Volunteer Welcome Banner ─── */}
      <Card className="border-[var(--color-info)]/30 bg-linear-to-r from-[var(--color-primary-light)]/50 to-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info" className="text-xs flex items-center gap-1">
                <HeartHandshake className="size-3.5" aria-hidden="true" />
                <span>Volunteer Workspace</span>
              </Badge>
              <Badge variant="outline" className="text-xs flex items-center gap-1">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                <span>Privacy Mode: Aggregates Only</span>
              </Badge>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-primary-dark)]">
              Welcome, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--color-text)] max-w-2xl">
              Partnering with <strong>{settings.schoolName}</strong>. View school-wide impact metrics, submit new external activity announcements, and track confirmed faculty assignments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => onNavigate('external-duties')}
              className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5"
            >
              <Briefcase className="size-4" aria-hidden="true" />
              <span>Submit / View Activities</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigate('calendar')}
              className="text-xs sm:text-sm font-medium flex items-center gap-1.5"
            >
              <Calendar className="size-4" aria-hidden="true" />
              <span>Activity Calendar</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* ─── Aggregate Metrics Grid (Zero Individual Student PII) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Total Enrolled Students
            </span>
            <GraduationCap className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {totalEnrolledStudents}
            </span>
            <span className="text-xs text-[var(--color-muted)]">school-wide aggregate</span>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Overall Attendance Rate
            </span>
            <TrendingUp className="size-5 text-[var(--color-success)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-success)]">
              {overallAttendancePercent}%
            </span>
            <span className="text-xs text-[var(--color-muted)]">school average</span>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Active Initiatives
            </span>
            <Briefcase className="size-5 text-[var(--color-info)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {confirmedActivities.length}
            </span>
            <span className="text-xs text-[var(--color-muted)]">
              confirmed ({submittedCount} pending)
            </span>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Faculty On-Site Today
            </span>
            <Users className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {teacherAvailability.presentOnSite} / {teacherAvailability.totalTeachers}
            </span>
            <span className="text-xs text-[var(--color-muted)]">aggregate staffing</span>
          </div>
        </Card>
      </div>

      {/* ─── Confirmed Activities & Coordination Shortcuts ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                Confirmed Partner Activities
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Approved external initiatives with confirmed school faculty participation.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate('external-duties')}
              className="text-xs"
            >
              View All
            </Button>
          </div>

          {confirmedActivities.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)] py-4">
              No confirmed external activities scheduled yet.
            </p>
          ) : (
            <div className="space-y-3">
              {confirmedActivities.map((act) => {
                const assignedTeachers = act.assignedTeacherIds
                  .map((id) => teacherMap.get(id))
                  .filter((t): t is NonNullable<typeof t> => Boolean(t))

                return (
                  <div
                    key={act.id}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--color-text)]">
                        {act.title}
                      </span>
                      <Badge variant="success" className="text-xs flex items-center gap-1">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        <span>Confirmed</span>
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
                      <span className="flex items-center gap-1">
                        <Building2 className="size-3.5" aria-hidden="true" />
                        {act.organisingInstitution}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3.5" aria-hidden="true" />
                        {act.startDate === act.endDate
                          ? act.startDate
                          : `${act.startDate} to ${act.endDate}`}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {act.location}
                      </span>
                    </div>
                    {assignedTeachers.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-medium text-[var(--color-muted)]">
                          Assigned Faculty:
                        </span>
                        {assignedTeachers.map((t) => (
                          <Badge key={t.id} variant="outline" className="text-[11px] bg-white">
                            {t.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <CardHeader className="p-0">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
              <span>Privacy & Coordination Guide</span>
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              In compliance with school privacy policy (FR-004, SC-007), volunteer accounts display school-wide totals only. Individual student names, IDs, attendance logs, and dropout details remain confidential to authorised teachers.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigate('external-duties')}
              className="w-full flex items-center justify-between text-xs"
            >
              <span>Manage Announcements ({submittedCount} submitted)</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigate('teachers')}
              className="w-full flex items-center justify-between text-xs"
            >
              <span>View Faculty Directory</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigate('calendar')}
              className="w-full flex items-center justify-between text-xs"
            >
              <span>Open Shared Calendar</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

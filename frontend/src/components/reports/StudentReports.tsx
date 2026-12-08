// Saarthi Student Analytics Reports Component (T044)
// Cites: spec.md FR-140, FR-142, FR-143, FR-004, SC-008
// Displays student enrolment, attendance patterns, irregular attendance alerts,
// dropout reason distribution (Recharts), re-enrolment trends, and follow-up outcomes
// with working date-range filtering. Strictly inaccessible to Educational Volunteers.

import { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { format, endOfMonth } from 'date-fns'
import { useSaarthi } from '@/context/useSaarthi'
import { calculateStudentAbsenceAlert, getCurrentMonthStartDate } from '@/lib/calculations'
import { AccessDenied } from '@/components/common/AccessDenied'
import { DROPOUT_REASONS } from '@/components/students/DropoutDialog'
import { FOLLOW_UP_OUTCOMES } from '@/components/students/FollowUpDialog'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  BarChart3,
  GraduationCap,
  AlertTriangle,
  UserX,
  RefreshCw,
  RotateCcw,
  PhoneCall,
} from 'lucide-react'
import { cn } from 'cn'

export interface StudentReportsProps {
  className?: string
}

function isDateInRange(date: string, dateFrom: string, dateTo: string): boolean {
  if (dateFrom && date < dateFrom) return false
  if (dateTo && date > dateTo) return false
  return true
}

export function StudentReports({ className }: StudentReportsProps) {
  const { currentUser, students, studentAttendance, settings } = useSaarthi()

  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Role-scoped student list
  const accessibleStudents = useMemo(() => {
    if (isVolunteer) return []
    if (!isLead && currentUser.assignedClasses.length > 0) {
      return students.filter((s) =>
        currentUser.assignedClasses.includes(`${s.class}-${s.section}`),
      )
    }
    return students
  }, [isVolunteer, isLead, currentUser.assignedClasses, students])

  const accessibleStudentIds = useMemo(
    () => new Set(accessibleStudents.map((s) => s.id)),
    [accessibleStudents],
  )

  // Filtered attendance entries for accessible students
  const filteredAttendanceEntries = useMemo(() => {
    if (isVolunteer) return []
    return Object.values(studentAttendance)
      .flat()
      .filter(
        (entry) =>
          accessibleStudentIds.has(entry.studentId) &&
          isDateInRange(entry.date, dateFrom, dateTo),
      )
  }, [isVolunteer, studentAttendance, accessibleStudentIds, dateFrom, dateTo])

  // Daily attendance pattern series for BarChart
  const attendanceTrendData = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; Present: number; Absent: number; Late: number; Excused: number }
    >()
    for (const entry of filteredAttendanceEntries) {
      const existing = byDate.get(entry.date) ?? {
        date: entry.date,
        Present: 0,
        Absent: 0,
        Late: 0,
        Excused: 0,
      }
      if (entry.status === 'present') existing.Present += 1
      else if (entry.status === 'absent') existing.Absent += 1
      else if (entry.status === 'late') existing.Late += 1
      else if (entry.status === 'excused') existing.Excused += 1
      byDate.set(entry.date, existing)
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date))
  }, [filteredAttendanceEntries])

  const attendanceRatePercent = useMemo(() => {
    if (filteredAttendanceEntries.length === 0) return 0
    const presentCount = filteredAttendanceEntries.filter(
      (e) => e.status === 'present' || e.status === 'late',
    ).length
    return Math.round((presentCount / filteredAttendanceEntries.length) * 100)
  }, [filteredAttendanceEntries])

  // Irregular attendance alerts (uses full rolling attendance context per spec)
  const irregularAlertsCount = useMemo(() => {
    if (isVolunteer) return 0
    const allEntries = Object.values(studentAttendance).flat()
    return accessibleStudents.filter(
      (s) =>
        s.enrolmentStatus === 'enrolled' &&
        calculateStudentAbsenceAlert(s.id, allEntries, settings).hasAlert,
    ).length
  }, [isVolunteer, accessibleStudents, studentAttendance, settings])

  // Filtered dropouts & reason distribution
  const filteredDropouts = useMemo(() => {
    return accessibleStudents.flatMap((s) =>
      s.dropouts
        .filter((d) => isDateInRange(d.dropoutDate, dateFrom, dateTo))
        .map((d) => ({ student: s, dropout: d })),
    )
  }, [accessibleStudents, dateFrom, dateTo])

  const dropoutReasonChartData = useMemo(() => {
    const counts = new Map<string, number>()
    for (const { dropout } of filteredDropouts) {
      counts.set(dropout.reasonCategory, (counts.get(dropout.reasonCategory) ?? 0) + 1)
    }
    return Array.from(counts.entries()).map(([category, count]) => {
      const fullLabel = DROPOUT_REASONS.find((r) => r.value === category)?.label ?? category
      const shortLabel = fullLabel.split('(')[0].trim()
      return { reason: shortLabel, count }
    })
  }, [filteredDropouts])

  // Filtered re-enrolments
  const filteredReEnrolments = useMemo(() => {
    return accessibleStudents
      .flatMap((s) =>
        s.reEnrolments
          .filter((r) => isDateInRange(r.reEnrolmentDate, dateFrom, dateTo))
          .map((r) => ({ student: s, reEnrolment: r })),
      )
      .sort((a, b) => b.reEnrolment.reEnrolmentDate.localeCompare(a.reEnrolment.reEnrolmentDate))
  }, [accessibleStudents, dateFrom, dateTo])

  // Filtered follow-up outcomes
  const followUpOutcomeCounts = useMemo(() => {
    const allFollowUps = accessibleStudents.flatMap((s) =>
      s.followUps.filter((f) => isDateInRange(f.date, dateFrom, dateTo)),
    )
    return FOLLOW_UP_OUTCOMES.map((opt) => ({
      outcome: opt.value,
      label: opt.label.split('(')[0].trim(),
      count: allFollowUps.filter((f) => f.outcome === opt.value).length,
    }))
  }, [accessibleStudents, dateFrom, dateTo])

  const totalFollowUpsInRange = useMemo(
    () => followUpOutcomeCounts.reduce((acc, item) => acc + item.count, 0),
    [followUpOutcomeCounts],
  )

  // Strict Volunteer Privacy Guard (FR-004, SC-007)
  if (isVolunteer) {
    return (
      <AccessDenied
        title="Student Analytics Restricted"
        message="Educational Volunteers have access to aggregate overview figures only. Detailed student attendance patterns, dropout breakdowns, and follow-up reports are restricted to school staff."
      />
    )
  }

  const enrolledCount = accessibleStudents.filter((s) => s.enrolmentStatus === 'enrolled').length
  const currentDroppedOutCount = accessibleStudents.filter(
    (s) => s.enrolmentStatus === 'dropped-out',
  ).length

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)] tracking-tight flex items-center gap-2">
            <BarChart3 className="size-6 text-[var(--color-primary)]" aria-hidden="true" />
            <span>Student Analytics & Retention Reports</span>
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            {isLead
              ? 'School-wide attendance trends, dropout reason analysis, re-enrolments, and follow-up outcomes.'
              : `Scoped to your assigned classes (${currentUser.assignedClasses.join(', ') || 'All'}).`}
          </p>
        </div>
        <Badge variant="outline" className="w-fit text-xs">
          {isLead ? 'School-Wide Scope' : 'Assigned Class Scope'}
        </Badge>
      </div>

      {/* ─── Date-Range Filter Controls (FR-142, SC-008) ─── */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Input
            id="student-reports-from"
            type="date"
            label="From Date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="text-xs h-9"
          />
          <Input
            id="student-reports-to"
            type="date"
            label="To Date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="text-xs h-9"
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const start = getCurrentMonthStartDate()
                setDateFrom(format(start, 'yyyy-MM-dd'))
                setDateTo(format(endOfMonth(start), 'yyyy-MM-dd'))
              }}
              className="text-xs h-9"
            >
              This Month
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDateFrom('')
                setDateTo('')
              }}
              className="text-xs h-9 flex items-center gap-1 text-[var(--color-muted)]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>All Dates</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* ─── KPI Cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>Total Enrolled</span>
            <GraduationCap className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">{enrolledCount}</div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            {filteredAttendanceEntries.length > 0
              ? `${attendanceRatePercent}% attendance in range`
              : 'No attendance entries in range'}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>Irregular Alerts</span>
            <AlertTriangle className="size-4 text-[var(--color-accent)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {irregularAlertsCount}
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            Active threshold flags
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>Dropouts (Filtered)</span>
            <UserX className="size-4 text-[var(--color-error)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {filteredDropouts.length}
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            {currentDroppedOutCount} currently dropped out
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>Re-Enrolments (Filtered)</span>
            <RefreshCw className="size-4 text-[var(--color-success)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-success)]">
            {filteredReEnrolments.length}
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            Students returned to school
          </div>
        </Card>
      </div>

      {/* ─── Charts Row (FR-143: Charts where they aid trend/distribution comprehension) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dropout Reason Distribution Bar Chart */}
        <Card className="p-5 flex flex-col gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">
              Dropout Reason Distribution
            </h2>
            <p className="text-xs text-[var(--color-muted)]">
              Explicitly recorded dropout reasons in the selected date range.
            </p>
          </div>
          {dropoutReasonChartData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center rounded-lg border border-dashed border-[var(--color-border)] text-xs text-[var(--color-muted)]">
              No dropout events recorded in the selected date range.
            </div>
          ) : (
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={dropoutReasonChartData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="reason" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Dropout Events" fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Attendance Patterns Bar Chart */}
        <Card className="p-5 flex flex-col gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">
              Daily Attendance Patterns
            </h2>
            <p className="text-xs text-[var(--color-muted)]">
              Breakdown of Present, Late, Absent, and Excused entries across recorded dates.
            </p>
          </div>
          {attendanceTrendData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center rounded-lg border border-dashed border-[var(--color-border)] text-xs text-[var(--color-muted)]">
              No student attendance records recorded in the selected date range.
            </div>
          ) : (
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={attendanceTrendData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Present" fill="#16A34A" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Late" fill="#0284C7" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Absent" fill="#DC2626" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Excused" fill="#D97706" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* ─── Follow-Up Outcomes & Re-Enrolment Log ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <PhoneCall className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>Follow-Up Outcomes ({totalFollowUpsInRange})</span>
            </h2>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {followUpOutcomeCounts.map((row) => (
              <div key={row.outcome} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                <span className="text-[var(--color-text)]">{row.label}</span>
                <Badge variant={row.count > 0 ? 'default' : 'muted'}>{row.count}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 flex flex-col gap-3">
          <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
            <RefreshCw className="size-4 text-[var(--color-success)]" aria-hidden="true" />
            <span>Re-Enrolment Trends ({filteredReEnrolments.length})</span>
          </h2>
          {filteredReEnrolments.length === 0 ? (
            <p className="text-xs sm:text-sm text-[var(--color-muted)] py-4">
              No re-enrolment events recorded in the selected date range.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {filteredReEnrolments.map(({ student, reEnrolment }) => (
                <div
                  key={reEnrolment.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs sm:text-sm"
                >
                  <div>
                    <span className="font-semibold text-[var(--color-text)]">{student.name}</span>
                    <span className="text-[var(--color-muted)] ml-2">
                      Class {student.class}-{student.section}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">
                    Re-enrolled <strong className="text-[var(--color-success)]">{reEnrolment.reEnrolmentDate}</strong> by{' '}
                    {reEnrolment.recordedBy}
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

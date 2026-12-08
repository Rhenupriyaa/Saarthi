// Saarthi Teacher Availability & Staffing Reports Component (T045)
// Cites: spec.md FR-141, FR-142, FR-143, FR-003, FR-004, FR-120, FR-121
// Displays daily teacher availability, on-site headcount vs threshold, staffing warnings,
// external duty frequencies, and leave summaries with date-range filtering.
// Strictly blocks Educational Volunteers (FR-004) and limits personal attendance breakdowns
// for non-lead teachers to their own record only (FR-003).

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
import { calculateTeacherAvailability, getCurrentMonthStartDate, resolveTeacherForUser } from '@/lib/calculations'
import { AccessDenied } from '@/components/common/AccessDenied'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import {
  Users,
  ShieldAlert,
  Briefcase,
  CalendarCheck,
  RotateCcw,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { cn } from 'cn'

export interface TeacherReportsProps {
  className?: string
}

function isDateInRange(date: string, dateFrom: string, dateTo: string): boolean {
  if (dateFrom && date < dateFrom) return false
  if (dateTo && date > dateTo) return false
  return true
}

function rangeOverlaps(startDate: string, endDate: string, dateFrom: string, dateTo: string): boolean {
  if (dateFrom && endDate < dateFrom) return false
  if (dateTo && startDate > dateTo) return false
  return true
}

export function TeacherReports({ className }: TeacherReportsProps) {
  const {
    currentUser,
    teachers,
    teacherAttendance,
    leaves,
    activities,
    assignments,
    settings,
  } = useSaarthi()

  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  const ownTeacher = useMemo(
    () => resolveTeacherForUser(currentUser, teachers),
    [currentUser, teachers],
  )

  const confirmedActivityDatesMap = useMemo(() => {
    const map = new Map<string, { startDate: string; endDate: string }>()
    for (const act of activities) {
      if (act.status === 'confirmed') {
        map.set(act.id, { startDate: act.startDate, endDate: act.endDate })
      }
    }
    return map
  }, [activities])

  // Dates that have recorded teacher attendance within selected range
  const recordedDatesInRange = useMemo(() => {
    return Object.keys(teacherAttendance)
      .filter((d) => isDateInRange(d, dateFrom, dateTo))
      .sort()
  }, [teacherAttendance, dateFrom, dateTo])

  // Daily availability breakdown across recorded dates in range
  const dailyAvailabilitySeries = useMemo(() => {
    return recordedDatesInRange.map((date) => {
      const calc = calculateTeacherAvailability(
        date,
        teachers.length,
        teacherAttendance[date] || [],
        leaves,
        assignments,
        confirmedActivityDatesMap,
        settings,
      )
      return {
        date,
        'On-Site Present': calc.presentOnSite,
        'External Duty': calc.onExternalDuty,
        'On Leave': calc.onLeave,
        Absent: calc.absent,
        threshold: settings.minimumStaffingHeadcount,
        warningTriggered: calc.isStaffingWarningTriggered,
        deficitCount: calc.deficitCount,
      }
    })
  }, [
    recordedDatesInRange,
    teachers.length,
    teacherAttendance,
    leaves,
    assignments,
    confirmedActivityDatesMap,
    settings,
  ])

  const staffingWarningsCount = useMemo(
    () => dailyAvailabilitySeries.filter((d) => d.warningTriggered).length,
    [dailyAvailabilitySeries],
  )

  // Leaves overlapping range
  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => rangeOverlaps(l.startDate, l.endDate, dateFrom, dateTo))
  }, [leaves, dateFrom, dateTo])

  // External activities overlapping range
  const filteredActivities = useMemo(() => {
    return activities
      .filter((a) => rangeOverlaps(a.startDate, a.endDate, dateFrom, dateTo))
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
  }, [activities, dateFrom, dateTo])

  // Faculty duty & leave summary rows (FR-003: Lead sees all; non-lead sees own record only)
  const visibleTeachers = useMemo(() => {
    if (isVolunteer) return []
    if (isLead) return teachers
    return ownTeacher ? [ownTeacher] : []
  }, [isVolunteer, isLead, teachers, ownTeacher])

  const teacherSummaryRows = useMemo(() => {
    const allAttendance = Object.values(teacherAttendance)
      .flat()
      .filter((e) => isDateInRange(e.date, dateFrom, dateTo))

    return visibleTeachers.map((teacher) => {
      const entries = allAttendance.filter((e) => e.teacherId === teacher.id)
      const presentDays = entries.filter((e) => e.status === 'present').length
      const absentDays = entries.filter((e) => e.status === 'absent').length
      const leavePeriods = filteredLeaves.filter((l) => l.teacherId === teacher.id).length
      const confirmedDuties = filteredActivities.filter(
        (act) =>
          act.status === 'confirmed' && act.assignedTeacherIds.includes(teacher.id),
      ).length

      return {
        teacher,
        presentDays,
        absentDays,
        leavePeriods,
        confirmedDuties,
      }
    })
  }, [visibleTeachers, teacherAttendance, dateFrom, dateTo, filteredLeaves, filteredActivities])

  if (isVolunteer) {
    return (
      <AccessDenied
        title="Teacher Reports Restricted"
        message="Educational Volunteers have access to aggregate overview metrics only. Individual teacher attendance and leave reports are restricted to authorised school staff (FR-004)."
      />
    )
  }

  const latestDay = dailyAvailabilitySeries[dailyAvailabilitySeries.length - 1]
  const totalConfirmedDuties = filteredActivities.filter((a) => a.status === 'confirmed').length
  const totalSubmittedDuties = filteredActivities.filter((a) => a.status === 'submitted').length

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)] tracking-tight flex items-center gap-2">
            <Users className="size-6 text-[var(--color-primary)]" aria-hidden="true" />
            <span>Teacher Availability & Staffing Reports</span>
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            {isLead
              ? 'School-wide faculty headcount, leave frequency, staffing threshold warnings, and external duty summaries.'
              : 'Aggregate school staffing headcount plus your personal attendance and duty summary (FR-003).'}
          </p>
        </div>
        <Badge variant="outline" className="w-fit text-xs">
          Threshold: {settings.minimumStaffingHeadcount} On-Site Teachers
        </Badge>
      </div>

      {/* ─── Date-Range Filter Controls (FR-142) ─── */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Input
            id="teacher-reports-from"
            type="date"
            label="From Date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="text-xs h-9"
          />
          <Input
            id="teacher-reports-to"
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
            <span>Total Faculty</span>
            <Users className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">{teachers.length}</div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            {latestDay
              ? `${latestDay['On-Site Present']} on-site on ${latestDay.date}`
              : 'No daily roster in range'}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>Leave Periods (Range)</span>
            <CalendarCheck className="size-4 text-[var(--color-accent)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {filteredLeaves.length}
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            Approved leave entries
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>Staffing Warnings</span>
            <ShieldAlert className="size-4 text-[var(--color-error)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {staffingWarningsCount}
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            Days below {settings.minimumStaffingHeadcount} minimum
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)] uppercase">
            <span>External Activities</span>
            <Briefcase className="size-4 text-[var(--color-info)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {filteredActivities.length}
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">
            {totalConfirmedDuties} confirmed, {totalSubmittedDuties} submitted
          </div>
        </Card>
      </div>

      {/* ─── Daily Staffing & Attendance Breakdown Chart ─── */}
      <Card className="p-5 flex flex-col gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text)]">
            Daily Faculty Availability Breakdown
          </h2>
          <p className="text-xs text-[var(--color-muted)]">
            Aggregate headcount split across On-Site Present, External Duty, On Leave, and Absent.
          </p>
        </div>

        {dailyAvailabilitySeries.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center rounded-lg border border-dashed border-[var(--color-border)] text-xs text-[var(--color-muted)]">
            No teacher attendance logs recorded in the selected date range.
          </div>
        ) : (
          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={dailyAvailabilitySeries}
                margin={{ top: 10, right: 16, left: -12, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="On-Site Present" fill="#16A34A" radius={[3, 3, 0, 0]} />
                <Bar dataKey="External Duty" fill="#0284C7" radius={[3, 3, 0, 0]} />
                <Bar dataKey="On Leave" fill="#D97706" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Absent" fill="#DC2626" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* ─── Duty Frequencies & Leave Summary Table (FR-003 Compliant) ─── */}
      <Card className="overflow-hidden">
        <div className="p-5 border-b border-[var(--color-border)]">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {isLead ? 'Faculty Duty Frequency & Leave Summary' : 'Your Duty Frequency & Leave Summary'}
          </h2>
          <p className="text-xs text-[var(--color-muted)]">
            {isLead
              ? 'Per-teacher attendance, approved leave counts, and confirmed external duties in range.'
              : 'Other teachers’ personal attendance and leave records are kept confidential (FR-003).'}
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Teacher</TableHead>
              <TableHead>Subjects</TableHead>
              <TableHead className="text-right">Present Days</TableHead>
              <TableHead className="text-right">Absent Days</TableHead>
              <TableHead className="text-right">Leave Records</TableHead>
              <TableHead className="text-right">Confirmed Duties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teacherSummaryRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-sm text-[var(--color-muted)]">
                  No teacher summary records available.
                </TableCell>
              </TableRow>
            ) : (
              teacherSummaryRows.map(({ teacher, presentDays, absentDays, leavePeriods, confirmedDuties }) => (
                <TableRow key={teacher.id}>
                  <TableCell>
                    <div className="font-semibold text-[var(--color-text)]">{teacher.name}</div>
                    <div className="text-xs text-[var(--color-muted)] font-mono">{teacher.teacherId}</div>
                  </TableCell>
                  <TableCell className="text-xs text-[var(--color-muted)]">
                    {teacher.subjects.join(', ')}
                  </TableCell>
                  <TableCell className="text-right font-medium text-[var(--color-success)]">
                    {presentDays}
                  </TableCell>
                  <TableCell className="text-right font-medium text-[var(--color-error)]">
                    {absentDays}
                  </TableCell>
                  <TableCell className="text-right">{leavePeriods}</TableCell>
                  <TableCell className="text-right font-semibold text-[var(--color-primary)]">
                    {confirmedDuties}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* ─── External Activity Summary ─── */}
      <Card className="p-5 flex flex-col gap-3">
        <h2 className="text-base font-bold text-[var(--color-text)]">
          External Activity & Override Summary ({filteredActivities.length})
        </h2>
        {filteredActivities.length === 0 ? (
          <p className="text-xs sm:text-sm text-[var(--color-muted)]">
            No external activities fall within the selected date range.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {filteredActivities.map((act) => {
              const actAssignments = assignments.filter((a) => a.activityId === act.id)
              const hasOverride = actAssignments.some(
                (a) => a.hasStaffingWarningOverride || a.hasConflictOverride,
              )

              return (
                <div
                  key={act.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--color-text)]">{act.title}</span>
                      <Badge
                        variant={act.status === 'confirmed' ? 'success' : 'warning'}
                        className="text-[11px] capitalize"
                      >
                        {act.status === 'confirmed' ? (
                          <CheckCircle2 className="size-3 mr-1" aria-hidden="true" />
                        ) : (
                          <Clock className="size-3 mr-1" aria-hidden="true" />
                        )}
                        {act.status}
                      </Badge>
                      {hasOverride && (
                        <Badge variant="risk" className="text-[10px]">
                          Lead Override Logged
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-muted)]">
                      {act.organisingInstitution} • {act.startDate} to {act.endDate} • {act.location}
                    </p>
                  </div>
                  <div className="text-xs text-[var(--color-muted)] shrink-0">
                    {act.assignedTeacherIds.length} teacher(s) assigned
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}

// Saarthi Shared Activity Calendar Component (T039)
// Cites: spec.md FR-110, FR-111, US5, US4
// Interactive monthly calendar and filterable schedule showing confirmed (and filterable) external activities,
// dates, locations, confirmation status, and assigned teachers. Zero student PII exposed.

import { useState, useMemo } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
} from 'date-fns'
import { useSaarthi } from '@/context/useSaarthi'
import type { ActivityStatus, ExternalActivity } from '@/types/teacher'
import { getCurrentMonthStartDate, getTodayDateString, resolveTeacherForUser } from '@/lib/calculations'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Building2,
  Users,
  Clock,
  CheckCircle2,
  Briefcase,
  RotateCcw,
} from 'lucide-react'
import { cn } from 'cn'

export interface ActivityCalendarProps {
  onOpenActivities?: () => void
  className?: string
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function ActivityCalendar({ onOpenActivities, className }: ActivityCalendarProps) {
  const { activities, teachers, currentUser } = useSaarthi()
  const todayStr = getTodayDateString()

  const [activeMonth, setActiveMonth] = useState<Date>(() => getCurrentMonthStartDate())
  const [statusFilter, setStatusFilter] = useState<'all' | ActivityStatus>('confirmed')
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const teacherMap = useMemo(() => {
    return new Map(teachers.map((t) => [t.id, t]))
  }, [teachers])

  const ownTeacher = useMemo(
    () => resolveTeacherForUser(currentUser, teachers),
    [currentUser, teachers],
  )

  // Activities filtered by status and explicit date range (FR-111)
  const filteredActivities = useMemo(() => {
    return activities
      .filter((act) => {
        if (statusFilter !== 'all' && act.status !== statusFilter) {
          return false
        }
        // Inclusive overlap check with [dateFrom, dateTo]
        if (dateFrom && act.endDate < dateFrom) {
          return false
        }
        if (dateTo && act.startDate > dateTo) {
          return false
        }
        return true
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
  }, [activities, statusFilter, dateFrom, dateTo])

  // Calendar days for activeMonth
  const monthGrid = useMemo(() => {
    const start = startOfMonth(activeMonth)
    const end = endOfMonth(activeMonth)
    const days = eachDayOfInterval({ start, end })
    const leadingEmptyDays = getDay(start)
    return { start, end, days, leadingEmptyDays }
  }, [activeMonth])

  // Map YYYY-MM-DD -> matching activities for the active month
  const dayActivitiesMap = useMemo(() => {
    const map = new Map<string, ExternalActivity[]>()
    for (const day of monthGrid.days) {
      const dateStr = format(day, 'yyyy-MM-dd')
      const matches = filteredActivities.filter(
        (act) => act.startDate <= dateStr && act.endDate >= dateStr,
      )
      if (matches.length > 0) {
        map.set(dateStr, matches)
      }
    }
    return map
  }, [monthGrid.days, filteredActivities])

  // Schedule list: if user clicked a day, show that day's activities; otherwise show month activities (or all date-range filtered if dateFrom/dateTo set)
  const activeMonthStr = format(activeMonth, 'yyyy-MM')
  const monthStartStr = `${activeMonthStr}-01`
  const monthEndStr = format(monthGrid.end, 'yyyy-MM-dd')

  const displayedScheduleActivities = useMemo(() => {
    if (selectedDate) {
      return filteredActivities.filter(
        (act) => act.startDate <= selectedDate && act.endDate >= selectedDate,
      )
    }
    if (dateFrom || dateTo) {
      return filteredActivities
    }
    return filteredActivities.filter(
      (act) => act.startDate <= monthEndStr && act.endDate >= monthStartStr,
    )
  }, [selectedDate, filteredActivities, dateFrom, dateTo, monthStartStr, monthEndStr])

  const counts = useMemo(() => {
    return {
      confirmed: activities.filter((a) => a.status === 'confirmed').length,
      submitted: activities.filter((a) => a.status === 'submitted').length,
      all: activities.length,
    }
  }, [activities])

  const handleResetFilters = () => {
    setStatusFilter('confirmed')
    setDateFrom('')
    setDateTo('')
    setSelectedDate(null)
    setActiveMonth(getCurrentMonthStartDate())
  }

  const renderStatusBadge = (status: ActivityStatus) => {
    switch (status) {
      case 'confirmed':
        return (
          <Badge variant="success" className="text-xs flex items-center gap-1">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Confirmed</span>
          </Badge>
        )
      case 'submitted':
        return (
          <Badge variant="warning" className="text-xs flex items-center gap-1">
            <Clock className="size-3" aria-hidden="true" />
            <span>Submitted</span>
          </Badge>
        )
      case 'cancelled':
        return (
          <Badge variant="muted" className="text-xs">
            Cancelled
          </Badge>
        )
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)] tracking-tight flex items-center gap-2">
            <CalendarIcon className="size-6 text-[var(--color-primary)]" aria-hidden="true" />
            <span>Shared Activity Calendar</span>
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            School-wide schedule of external activities, venues, confirmation status, and assigned teachers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenActivities && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenActivities}
              className="flex items-center gap-1.5"
            >
              <Briefcase className="size-4" aria-hidden="true" />
              <span>External Duties List</span>
            </Button>
          )}
        </div>
      </div>

      {/* ─── Filter Controls (FR-111: Date Range & Status) ─── */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <Select
              id="calendar-status-filter"
              label="Activity Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | ActivityStatus)
                setSelectedDate(null)
              }}
              className="text-xs h-9"
            >
              <option value="confirmed">Confirmed Only ({counts.confirmed})</option>
              <option value="all">All Statuses ({counts.all})</option>
              <option value="submitted">Submitted ({counts.submitted})</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>

          <Input
            id="calendar-date-from"
            type="date"
            label="From Date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value)
              setSelectedDate(null)
            }}
            className="text-xs h-9"
          />

          <Input
            id="calendar-date-to"
            type="date"
            label="To Date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value)
              setSelectedDate(null)
            }}
            className="text-xs h-9"
          />

          <div className="flex items-center gap-1.5 sm:col-span-2 lg:col-span-2 justify-start lg:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveMonth(getCurrentMonthStartDate())
                setSelectedDate(null)
              }}
              className="text-xs h-9"
            >
              This Month
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveMonth(addMonths(getCurrentMonthStartDate(), 1))
                setSelectedDate(null)
              }}
              className="text-xs h-9"
            >
              Next Month
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="text-xs h-9 flex items-center gap-1 text-[var(--color-muted)]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* ─── Calendar Grid + Agenda Split ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar Grid */}
        <Card className="p-4 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {format(activeMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous month"
                onClick={() => {
                  setActiveMonth((prev) => subMonths(prev, 1))
                  setSelectedDate(null)
                }}
                className="size-8"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveMonth(getCurrentMonthStartDate())
                  setSelectedDate(todayStr)
                }}
                className="text-xs h-8"
              >
                Today
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Next month"
                onClick={() => {
                  setActiveMonth((prev) => addMonths(prev, 1))
                  setSelectedDate(null)
                }}
                className="size-8"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: monthGrid.leadingEmptyDays }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="min-h-[68px] sm:min-h-[82px] rounded-lg bg-[var(--color-bg)]/40 border border-transparent"
              />
            ))}

            {monthGrid.days.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd')
              const dayActs = dayActivitiesMap.get(dateStr) || []
              const isToday = dateStr === todayStr
              const isSelected = dateStr === selectedDate

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate((prev) => (prev === dateStr ? null : dateStr))}
                  aria-label={`${format(day, 'MMMM d, yyyy')}${dayActs.length > 0 ? `, ${dayActs.length} activity` : ''}`}
                  aria-pressed={isSelected}
                  className={cn(
                    'min-h-[68px] sm:min-h-[82px] rounded-lg border p-1.5 text-left flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/50'
                      : dayActs.length > 0
                        ? 'border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]/60'
                        : 'border-[var(--color-border)]/70 bg-white/70 hover:bg-[var(--color-bg)]',
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={cn(
                        'text-xs font-semibold leading-none',
                        isToday
                          ? 'inline-flex size-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-white'
                          : 'text-[var(--color-text)]',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    {dayActs.length > 0 && (
                      <span className="text-[10px] font-bold text-[var(--color-primary)]">
                        {dayActs.length}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-0.5 w-full mt-1 overflow-hidden">
                    {dayActs.slice(0, 2).map((act) => (
                      <span
                        key={act.id}
                        title={act.title}
                        className={cn(
                          'truncate rounded px-1 py-0.5 text-[10px] font-medium leading-tight',
                          act.status === 'confirmed'
                            ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                            : act.status === 'submitted'
                              ? 'bg-[var(--color-accent-light)] text-[var(--color-text)]'
                              : 'bg-[var(--color-bg)] text-[var(--color-muted)]',
                        )}
                      >
                        {act.title}
                      </span>
                    ))}
                    {dayActs.length > 2 && (
                      <span className="text-[9px] text-[var(--color-muted)] px-1">
                        +{dayActs.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Activity Details / Schedule Panel */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-muted)]">
              {selectedDate
                ? `Activities on ${selectedDate}`
                : dateFrom || dateTo
                  ? 'Matching Date-Range Schedule'
                  : `${format(activeMonth, 'MMMM yyyy')} Schedule`}
            </h2>
            {selectedDate && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(null)}
                className="text-xs h-7 px-2"
              >
                Show Full Month
              </Button>
            )}
          </div>

          {displayedScheduleActivities.length === 0 ? (
            <Card className="p-6 text-center text-xs sm:text-sm text-[var(--color-muted)]">
              <p>No activities match the selected date and status filters.</p>
              {statusFilter === 'confirmed' && counts.submitted > 0 && (
                <p className="mt-2 text-xs">
                  There {counts.submitted === 1 ? 'is' : 'are'} {counts.submitted} pending{' '}
                  <strong>Submitted</strong> announcement{counts.submitted === 1 ? '' : 's'}. Switch{' '}
                  <strong>Activity Status</strong> to &ldquo;All Statuses&rdquo; to view unconfirmed submissions.
                </p>
              )}
            </Card>
          ) : (
            displayedScheduleActivities.map((activity) => {
              const assignedTeachers = activity.assignedTeacherIds
                .map((id) => teacherMap.get(id))
                .filter((t): t is NonNullable<typeof t> => Boolean(t))

              const isCurrentUserAssigned =
                Boolean(ownTeacher) &&
                activity.assignedTeacherIds.includes(ownTeacher!.id)

              return (
                <Card
                  key={activity.id}
                  className={cn(
                    'p-4 flex flex-col gap-2.5 border',
                    isCurrentUserAssigned
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/20'
                      : 'border-[var(--color-border)]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--color-text)] leading-snug">
                      {activity.title}
                    </h3>
                    {renderStatusBadge(activity.status)}
                  </div>

                  {isCurrentUserAssigned && (
                    <Badge variant="outline" className="w-fit text-[10px] py-0">
                      Assigned to You
                    </Badge>
                  )}

                  <div className="space-y-1 text-xs text-[var(--color-muted)]">
                    <div className="flex items-center gap-1.5 text-[var(--color-text)] font-medium">
                      <Building2 className="size-3.5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
                      <span>{activity.organisingInstitution}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {activity.startDate === activity.endDate
                          ? activity.startDate
                          : `${activity.startDate} to ${activity.endDate}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{activity.location}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--color-text)] leading-relaxed">
                    {activity.purpose}
                  </p>

                  <div className="pt-2 border-t border-[var(--color-border)]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)] mb-1.5">
                      <Users className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>
                        {activity.status === 'confirmed'
                          ? `Confirmed Teachers (${assignedTeachers.length})`
                          : 'Teacher Assignments'}
                      </span>
                    </div>
                    {activity.status === 'confirmed' && assignedTeachers.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {assignedTeachers.map((teacher) => (
                          <Badge
                            key={teacher.id}
                            variant={teacher.id === ownTeacher?.id ? 'default' : 'muted'}
                            className="text-[11px]"
                          >
                            {teacher.name}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--color-muted)]">
                        {activity.status === 'submitted'
                          ? 'Awaiting School Lead confirmation.'
                          : 'No teachers assigned.'}
                      </p>
                    )}
                  </div>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

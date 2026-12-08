// Saarthi Student Attendance Header Component (T016)
// Cites: spec.md FR-020, Constitution Principle II & VII

import { Calendar, Users, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react'
import { getTodayDateString } from '@/lib/calculations'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { cn } from 'cn'

export interface AttendanceHeaderProps {
  selectedClass: string
  onClassChange: (classCode: string) => void
  selectedDate: string
  onDateChange: (date: string) => void
  availableClasses: string[]
  totalStudents: number
  markedCount: number
  presentCount: number
  absentCount: number
  lateCount: number
  excusedCount: number
  onMarkAllPresent?: () => void
  className?: string
}

export function AttendanceHeader({
  selectedClass,
  onClassChange,
  selectedDate,
  onDateChange,
  availableClasses,
  totalStudents,
  markedCount,
  presentCount,
  absentCount,
  lateCount,
  excusedCount,
  onMarkAllPresent,
  className,
}: AttendanceHeaderProps) {
  const todayStr = getTodayDateString()
  const isToday = selectedDate === todayStr

  return (
    <div
      className={cn(
        'flex flex-col gap-5 rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-xs',
        className,
      )}
    >
      {/* ─── Top Row: Title & Classroom Context ─── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-primary)]">
            Student Attendance Roster
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-muted)]">
            Record daily attendance for students in your assigned classrooms.
          </p>
        </div>

        {/* Quick Action: Mark All Present */}
        {onMarkAllPresent && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onMarkAllPresent}
              className="border-[var(--color-success)] text-[var(--color-success)] hover:bg-[var(--color-success)]/10 font-medium"
            >
              <CheckCircle className="size-4 mr-1.5" />
              Mark All Present
            </Button>
          </div>
        )}
      </div>

      {/* ─── Middle Row: Filters & Date Pickers ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end pt-2 border-t border-[var(--color-border)]">
        {/* Class Selection */}
        <Select
          id="attendance-class-select"
          label="Class & Section:"
          value={selectedClass}
          onChange={(e) => onClassChange(e.target.value)}
          options={availableClasses.map((cls) => ({
            value: cls,
            label: `Class ${cls}`,
          }))}
        />

        {/* Date Selection */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="attendance-date-select"
            className="text-sm font-medium text-[var(--color-text)] flex items-center justify-between"
          >
            <span>Attendance Date:</span>
            {!isToday && (
              <button
                type="button"
                onClick={() => onDateChange(todayStr)}
                className="text-xs text-[var(--color-primary)] hover:underline font-semibold"
              >
                Reset to Today
              </button>
            )}
          </label>
          <div className="relative flex items-center">
            <input
              id="attendance-date-select"
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm text-[var(--color-text)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            />
            <Calendar className="size-4 text-[var(--color-muted)] absolute right-3 pointer-events-none" />
          </div>
        </div>

        {/* Class Status Pill */}
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
          <Users className="size-5 text-[var(--color-primary)] shrink-0" />
          <div className="flex flex-col min-w-0 text-xs">
            <span className="font-semibold text-[var(--color-text)] truncate">
              Class {selectedClass} Active Roster
            </span>
            <span className="text-[11px] text-[var(--color-muted)]">
              {totalStudents} student{totalStudents !== 1 ? 's' : ''} enrolled
            </span>
          </div>
        </div>
      </div>

      {/* ─── Bottom Row: Roster Summary Metrics Strip ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-[var(--color-border)]">
        {/* Total Marked */}
        <div className="flex flex-col items-center justify-center rounded-lg bg-[var(--color-bg)] p-2 text-center border border-[var(--color-border)]">
          <span className="text-[10px] font-semibold uppercase text-[var(--color-muted)]">
            Progress
          </span>
          <span className="text-sm font-bold text-[var(--color-text)]">
            {markedCount} / {totalStudents}
          </span>
        </div>

        {/* Present */}
        <div className="flex flex-col items-center justify-center rounded-lg bg-[var(--color-success)]/10 p-2 text-center border border-[var(--color-success)]/20">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[var(--color-success)]">
            <CheckCircle className="size-3" />
            <span>Present</span>
          </div>
          <span className="text-sm font-bold text-[var(--color-success)]">
            {presentCount}
          </span>
        </div>

        {/* Absent */}
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded-lg p-2 text-center border',
            absentCount > 0
              ? 'bg-[var(--color-error)]/10 text-[var(--color-error)] border-[var(--color-error)]/20'
              : 'bg-[var(--color-bg)] text-[var(--color-muted)] border-[var(--color-border)]',
          )}
        >
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase">
            <XCircle className="size-3" />
            <span>Absent</span>
          </div>
          <span className="text-sm font-bold">
            {absentCount}
          </span>
        </div>

        {/* Late */}
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded-lg p-2 text-center border',
            lateCount > 0
              ? 'bg-[var(--color-accent-light)] text-[var(--color-accent)] border-[var(--color-accent)]/30'
              : 'bg-[var(--color-bg)] text-[var(--color-muted)] border-[var(--color-border)]',
          )}
        >
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase">
            <Clock className="size-3" />
            <span>Late</span>
          </div>
          <span className="text-sm font-bold">
            {lateCount}
          </span>
        </div>

        {/* Excused */}
        <div
          className={cn(
            'col-span-2 sm:col-span-1 flex flex-col items-center justify-center rounded-lg p-2 text-center border',
            excusedCount > 0
              ? 'bg-[var(--color-info)]/10 text-[var(--color-info)] border-[var(--color-info)]/30'
              : 'bg-[var(--color-bg)] text-[var(--color-muted)] border-[var(--color-border)]',
          )}
        >
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase">
            <AlertCircle className="size-3" />
            <span>Excused</span>
          </div>
          <span className="text-sm font-bold">
            {excusedCount}
          </span>
        </div>
      </div>
    </div>
  )
}

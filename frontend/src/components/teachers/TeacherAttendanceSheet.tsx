// Saarthi Daily Teacher Attendance Grid (T030)
// Cites: spec.md FR-070, FR-071, FR-072, FR-003, FR-120
// Tracks Present, External Duty, On Leave, Absent statuses with Lead historical edit gate.

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { TeacherAttendanceStatus, TeacherAttendanceEntry } from '@/types/teacher'
import { getTodayDateString } from '@/lib/calculations'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { StaffingMeter } from '@/components/teachers/StaffingMeter'
import { AlertCircle, Save, CheckCircle2 } from 'lucide-react'
import { cn } from 'cn'

interface TeacherAttendanceSheetProps {
  onBack?: () => void
}

const ATTENDANCE_STATUS_OPTIONS: { value: TeacherAttendanceStatus; label: string; color: string }[] = [
  { value: 'present', label: 'Present', color: 'bg-[var(--color-success)] text-white' },
  { value: 'external-duty', label: 'External Duty', color: 'bg-[var(--color-secondary)] text-white' },
  { value: 'on-leave', label: 'On Leave', color: 'bg-[var(--color-warning)] text-[var(--color-text)]' },
  { value: 'absent', label: 'Absent', color: 'bg-[var(--color-error)] text-white' },
]

export function TeacherAttendanceSheet({ onBack }: TeacherAttendanceSheetProps) {
  const { teachers, teacherAttendance, recordTeacherAttendance, currentUser } = useSaarthi()
  const todayStr = getTodayDateString()

  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isToday = selectedDate === todayStr
  const isLead = currentUser.isAuthorisedSchoolLead
  const isVolunteer = currentUser.category === 'volunteer'

  // Access rule (FR-072): past dates require Authorised School Lead
  const canEdit = isToday || isLead

  // Existing attendance entries for selected date
  const existingEntries = useMemo(() => {
    return teacherAttendance[selectedDate] || []
  }, [teacherAttendance, selectedDate])

  // Local draft status map: teacherId -> TeacherAttendanceStatus
  const [draftStatuses, setDraftStatuses] = useState<Record<string, TeacherAttendanceStatus>>({})

  // Initialize draft statuses from existing entries or default to 'present'
  const currentStatuses = useMemo(() => {
    const map: Record<string, TeacherAttendanceStatus> = {}
    for (const teacher of teachers) {
      const existing = existingEntries.find((e) => e.teacherId === teacher.id)
      map[teacher.id] = draftStatuses[teacher.id] ?? existing?.status ?? 'present'
    }
    return map
  }, [teachers, existingEntries, draftStatuses])

  if (isVolunteer) {
    return (
      <Card className="p-8 text-center text-sm text-[var(--color-muted)]">
        <AlertCircle className="size-8 mx-auto mb-2 text-[var(--color-muted)]" />
        Educational Volunteers do not have access to individual teacher attendance grids (FR-004).
      </Card>
    )
  }

  const handleStatusChange = (teacherId: string, status: TeacherAttendanceStatus) => {
    if (!canEdit) return
    setDraftStatuses((prev) => ({
      ...prev,
      [teacherId]: status,
    }))
    setSuccessMessage(null)
  }

  const handleSaveAttendance = async () => {
    if (!canEdit) {
      setErrorMessage('Historical attendance modifications require Authorised School Lead approval (FR-072).')
      return
    }

    const activeTeachers = teachers.filter((t) => t.isActive !== false)
    const records: Omit<TeacherAttendanceEntry, 'id'>[] = activeTeachers.map((teacher) => ({
      teacherId: teacher.id,
      date: selectedDate,
      status: currentStatuses[teacher.id] || 'present',
      recordedBy: currentUser.name,
    }))

    setErrorMessage(null)
    setSuccessMessage(null)
    const result = await recordTeacherAttendance(selectedDate, records)
    if (!result.success) {
      setErrorMessage(result.error || 'Failed to save teacher attendance.')
      return
    }
    setSuccessMessage(`Teacher attendance for ${selectedDate} saved successfully.`)
    setDraftStatuses({})
  }

  const handleMarkAllPresent = () => {
    if (!canEdit) return
    const allPresent: Record<string, TeacherAttendanceStatus> = {}
    teachers.forEach((t) => {
      allPresent[t.id] = 'present'
    })
    setDraftStatuses(allPresent)
    setSuccessMessage(null)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--color-text)] tracking-tight">Daily Teacher Attendance</h1>
            {isLead && (
              <Badge variant="outline" className="border-[var(--color-primary)] text-[var(--color-primary)] text-xs">
                Lead Approved
              </Badge>
            )}
          </div>
          <p className="text-sm text-[var(--color-muted)]">
            Log faculty presence, duty assignments, leaves, and absences across the school.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onBack && (
            <Button variant="outline" size="sm" onClick={onBack}>
              Back to Directory
            </Button>
          )}
          {canEdit && (
            <Button variant="outline" size="sm" onClick={handleMarkAllPresent}>
              Mark All Present
            </Button>
          )}
          {canEdit && (
            <Button size="sm" onClick={handleSaveAttendance} className="bg-[var(--color-primary)] text-white flex items-center gap-1.5">
              <Save className="size-4" />
              <span>Save Roster</span>
            </Button>
          )}
        </div>
      </div>

      {/* Date Selector & Staffing Meter Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        <Card className="p-4 md:col-span-1">
          <label
            htmlFor="teacher-attendance-date"
            className="text-xs font-semibold text-[var(--color-text)] block mb-1.5"
          >
            Attendance Date
          </label>
          <Input
            id="teacher-attendance-date"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value)
              setDraftStatuses({})
              setSuccessMessage(null)
              setErrorMessage(null)
            }}
            className="text-xs"
          />
          <div className="mt-2 text-xs text-[var(--color-muted)]">
            {isToday ? (
              <span className="text-[var(--color-success)] font-medium">Today's active roster</span>
            ) : isLead ? (
              <span className="text-[var(--color-primary)] font-medium">Historical date — Lead approval active</span>
            ) : (
              <span className="text-[var(--color-error)] font-medium">Historical date — View only (Lead required)</span>
            )}
          </div>
        </Card>

        <div className="md:col-span-2">
          <StaffingMeter date={selectedDate} />
        </div>
      </div>

      {/* Feedback banners */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-lg bg-[var(--color-success)]/10 border border-[var(--color-success)]/20 p-3 text-xs text-[var(--color-success)]">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-lg bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 p-3 text-xs text-[var(--color-error)]">
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {!canEdit && (
        <div className="flex items-center gap-2 rounded-lg bg-[var(--color-muted)]/10 border border-[var(--color-border)] p-3 text-xs text-[var(--color-muted)]">
          <AlertCircle className="size-4 shrink-0" />
          <span>
            You are viewing a past attendance date ({selectedDate}). Only an Authorised School Lead may edit historical records (FR-072).
          </span>
        </div>
      )}

      {/* Roster Table */}
      <Card>
        <CardHeader className="pb-3 border-b border-[var(--color-border)]">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-[var(--color-text)]">
              Faculty Roster — {selectedDate}
            </CardTitle>
            <div className="text-xs text-[var(--color-muted)]">
              {teachers.length} Faculty Members
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[var(--color-surface)]">
                <TableHead className="w-24">ID</TableHead>
                <TableHead>Teacher Name</TableHead>
                <TableHead>Subjects</TableHead>
                <TableHead className="text-center">Status Selection</TableHead>
                <TableHead className="text-right">Current Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teachers.map((teacher) => {
                const status = currentStatuses[teacher.id] || 'present'

                return (
                  <TableRow key={teacher.id} className="hover:bg-[var(--color-surface)]/50">
                    <TableCell className="font-mono text-xs font-semibold text-[var(--color-muted)]">
                      {teacher.teacherId}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-[var(--color-text)]">{teacher.name}</div>
                      <div className="text-xs text-[var(--color-muted)]">Classes: {teacher.assignedClasses.join(', ')}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {teacher.subjects.map((subj) => (
                          <Badge key={subj} variant="muted" className="text-[10px] py-0">
                            {subj}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div
                        className="inline-flex flex-wrap justify-center rounded-md border border-[var(--color-border)] p-0.5 bg-[var(--color-bg)]"
                        role="group"
                        aria-label={`Attendance status for ${teacher.name}`}
                      >
                        {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={!canEdit}
                            aria-pressed={status === opt.value}
                            aria-label={`Mark ${teacher.name} as ${opt.label}`}
                            onClick={() => handleStatusChange(teacher.id, opt.value)}
                            className={cn(
                              'px-2.5 py-1 text-xs font-medium rounded transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
                              status === opt.value
                                ? opt.color
                                : 'text-[var(--color-muted)] hover:text-[var(--color-text)]',
                              !canEdit && 'cursor-not-allowed opacity-60',
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={
                          status === 'present'
                            ? 'success'
                            : status === 'absent'
                              ? 'risk'
                              : 'warning'
                        }
                        className="text-xs capitalize"
                      >
                        {status.replace('-', ' ')}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

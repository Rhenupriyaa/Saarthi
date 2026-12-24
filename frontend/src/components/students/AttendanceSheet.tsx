// Saarthi Student Attendance Sheet Component (T017 + T018)
// Cites: spec.md FR-020, FR-024, data-model.md StudentAttendanceEntry, Constitution Principle II, VII, VIII

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { AttendanceHeader } from '@/components/students/AttendanceHeader'
import { AccessDenied } from '@/components/common/AccessDenied'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { StudentAttendanceStatus, StudentAttendanceEntry } from '@/types/student'
import { getTodayDateString } from '@/lib/calculations'
import {
  Save,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  History,
  ShieldAlert,
} from 'lucide-react'
import { cn } from 'cn'

export interface AttendanceSheetProps {
  initialClass?: string
  initialDate?: string
  className?: string
}

export function AttendanceSheet({
  initialClass,
  initialDate,
  className,
}: AttendanceSheetProps) {
  const {
    currentUser,
    students,
    studentAttendance,
    recordStudentAttendance,
  } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Determine available classes based on teacher assignments or all school classes for leads
  const availableClasses = useMemo(() => {
    if (isVolunteer) return []

    // Get all unique classes from the student directory
    const allClasses = Array.from(
      new Set(students.map((s) => `${s.class}-${s.section}`)),
    ).sort()

    // Non-lead teachers see their assigned classes first, or all assigned
    if (!isLead && currentUser.assignedClasses.length > 0) {
      return allClasses.filter((c) => currentUser.assignedClasses.includes(c))
    }

    return allClasses
  }, [isVolunteer, isLead, currentUser.assignedClasses, students])

  // Active class and date state
  const [selectedClassInput, setSelectedClassInput] = useState<string>(initialClass || '')
  const selectedClass = useMemo(() => {
    if (selectedClassInput && availableClasses.includes(selectedClassInput)) {
      return selectedClassInput
    }
    return availableClasses[0] || '8-A'
  }, [selectedClassInput, availableClasses])

  const todayStr = getTodayDateString()
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate || todayStr,
  )

  // Temporal analysis (spec FR-024)
  const isSameDay = selectedDate === todayStr
  const isPastDate = selectedDate < todayStr
  const isFutureDate = selectedDate > todayStr

  // Feedback banner state
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null)
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Filter students enrolled in the active class
  const classStudents = useMemo(() => {
    if (isVolunteer) return []
    return students
      .filter((s) => `${s.class}-${s.section}` === selectedClass && s.enrolmentStatus === 'enrolled')
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [isVolunteer, students, selectedClass])

  // Current recorded attendance for the selected date
  const existingDateEntries = useMemo(() => {
    return studentAttendance[selectedDate] || []
  }, [studentAttendance, selectedDate])

  // User edits in this editing session
  const [userEdits, setUserEdits] = useState<Record<string, StudentAttendanceStatus>>({})

  const classStudentIds = useMemo(
    () => new Set(classStudents.map((s) => s.id)),
    [classStudents],
  )

  // Merge existing records with active draft user edits, strictly scoped to active classStudents
  const draftStatuses = useMemo(() => {
    const existingMap: Record<string, StudentAttendanceStatus> = {}
    for (const entry of existingDateEntries) {
      if (classStudentIds.has(entry.studentId)) {
        existingMap[entry.studentId] = entry.status
      }
    }
    for (const [studentId, status] of Object.entries(userEdits)) {
      if (classStudentIds.has(studentId)) {
        existingMap[studentId] = status
      }
    }
    return existingMap
  }, [existingDateEntries, userEdits, classStudentIds])

  const handleClassChange = (newClass: string) => {
    setSelectedClassInput(newClass)
    setUserEdits({})
    setSaveSuccessMessage(null)
  }

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate)
    setUserEdits({})
    setSaveSuccessMessage(null)
  }

  // Check class permission for non-lead teachers
  const isClassAuthorised = useMemo(() => {
    if (isLead) return true
    if (currentUser.assignedClasses.length === 0) return true
    return currentUser.assignedClasses.includes(selectedClass)
  }, [isLead, currentUser.assignedClasses, selectedClass])

  // Temporal edit authorization check (FR-024)
  // Same-day: authorized class teachers and leads can edit.
  // Historical past-dates: strictly requires Authorised School Lead approval.
  // Future dates: locked.
  const canEdit = useMemo(() => {
    if (isFutureDate) return false
    if (isPastDate) return isLead
    return isClassAuthorised
  }, [isFutureDate, isPastDate, isLead, isClassAuthorised])

  // Calculate live count metrics
  const totalStudents = classStudents.length
  const markedCount = Object.keys(draftStatuses).length
  const presentCount = Object.values(draftStatuses).filter((s) => s === 'present').length
  const absentCount = Object.values(draftStatuses).filter((s) => s === 'absent').length
  const lateCount = Object.values(draftStatuses).filter((s) => s === 'late').length
  const excusedCount = Object.values(draftStatuses).filter((s) => s === 'excused').length

  // Quick Action: Mark All Present
  const handleMarkAllPresent = () => {
    if (!canEdit) return
    const next: Record<string, StudentAttendanceStatus> = {}
    for (const student of classStudents) {
      next[student.id] = 'present'
    }
    setUserEdits(next)
    setSaveSuccessMessage(null)
  }

  // Handle single student status toggle
  const handleStatusChange = (studentId: string, status: StudentAttendanceStatus) => {
    if (!canEdit) return
    setUserEdits((prev) => ({
      ...prev,
      [studentId]: status,
    }))
    setSaveSuccessMessage(null)
  }

  // Save attendance
  const handleSaveAttendance = async () => {
    if (!canEdit || classStudents.length === 0 || isSaving) return

    const records: Omit<StudentAttendanceEntry, 'id'>[] = classStudents
      .filter((student) => Boolean(draftStatuses[student.id]))
      .map((student) => ({
        studentId: student.id,
        date: selectedDate,
        status: draftStatuses[student.id],
        recordedBy: currentUser.name,
      }))

    if (records.length === 0) return

    setIsSaving(true)
    setSaveErrorMessage(null)
    setSaveSuccessMessage(null)

    const isHistoricalApproval = isPastDate && isLead
    const result = await recordStudentAttendance(selectedDate, records, isHistoricalApproval)
    setIsSaving(false)

    if (!result.success) {
      setSaveErrorMessage(result.error || 'Failed to save attendance.')
      return
    }

    setUserEdits({})
    setSaveSuccessMessage(
      `Attendance saved for ${records.length} students in Class ${selectedClass} on ${selectedDate}${
        isHistoricalApproval ? ' (Lead Approved Historical Update)' : ''
      }.`,
    )
  }

  // ─── Volunteer Privacy Gate (Principle VIII & SC-007) ───
  if (isVolunteer) {
    return (
      <AccessDenied
        title="Student Privacy Protected"
        message="Educational Volunteers are restricted to aggregate statistics only. Individual student records and attendance sheets are confidential to authorised school teachers."
      />
    )
  }

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Header Controls ─── */}
      <AttendanceHeader
        selectedClass={selectedClass}
        onClassChange={handleClassChange}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        availableClasses={availableClasses}
        totalStudents={totalStudents}
        markedCount={markedCount}
        presentCount={presentCount}
        absentCount={absentCount}
        lateCount={lateCount}
        excusedCount={excusedCount}
        onMarkAllPresent={canEdit ? handleMarkAllPresent : undefined}
      />

      {/* ─── Permission & Temporal State Banners (FR-024) ─── */}
      {isFutureDate && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs sm:text-sm text-[var(--color-muted)]">
          <AlertTriangle className="size-5 text-[var(--color-muted)] shrink-0" />
          <p>
            <strong>Future Date:</strong> Attendance cannot be recorded for future dates. Select today or a past date to view records.
          </p>
        </div>
      )}

      {isPastDate && !isLead && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs sm:text-sm text-[var(--color-text)]">
          <History className="size-5 text-[var(--color-primary)] shrink-0" />
          <p>
            <strong>Past Date (Read-Only):</strong> Modifying historical attendance records strictly requires Authorised School Lead approval. You are viewing Class {selectedClass} records in view-only mode.
          </p>
        </div>
      )}

      {isPastDate && isLead && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary-light)] p-4 text-xs sm:text-sm text-[var(--color-primary-dark)]">
          <ShieldAlert className="size-5 text-[var(--color-primary)] shrink-0" />
          <p>
            <strong>Historical Modification (School Lead Authorised):</strong> You are modifying past attendance records for {selectedDate}. Updates will be logged with your lead identity and timestamp in the audit history.
          </p>
        </div>
      )}

      {isSameDay && !isClassAuthorised && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-accent)] bg-[var(--color-accent-light)] p-4 text-xs sm:text-sm text-[var(--color-text)]">
          <AlertTriangle className="size-5 text-[var(--color-accent)] shrink-0" />
          <p>
            <strong>View Only Mode:</strong> You are not currently assigned to Class {selectedClass}. Only assigned class teachers or the Authorised School Lead can record or modify attendance.
          </p>
        </div>
      )}

      {/* ─── Success Feedback Banner ─── */}
      {saveSuccessMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-success)] bg-[var(--color-success)]/10 p-4 text-xs sm:text-sm text-[var(--color-success)]">
          <CheckCircle2 className="size-5 shrink-0" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      {/* ─── Error Feedback Banner ─── */}
      {saveErrorMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-danger)] bg-[var(--color-danger)]/10 p-4 text-xs sm:text-sm text-[var(--color-danger)]">
          <AlertTriangle className="size-5 shrink-0" />
          <span>{saveErrorMessage}</span>
        </div>
      )}

      {/* ─── Attendance Table ─── */}
      <Card className="p-0 overflow-hidden border-[var(--color-border)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
              <tr>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)] w-12 text-center">
                  #
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Student Name
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)] hidden sm:table-cell">
                  Roll / ID
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)] text-center">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-sm text-[var(--color-muted)]">
                    No active students enrolled in Class {selectedClass}.
                  </td>
                </tr>
              ) : (
                classStudents.map((student, index) => {
                  const currentStatus = draftStatuses[student.id]
                  const existingEntry = existingDateEntries.find((e) => e.studentId === student.id)

                  return (
                    <tr
                      key={student.id}
                      className={cn(
                        'transition-colors hover:bg-[var(--color-bg)]',
                        currentStatus === 'absent' && 'bg-[var(--color-error)]/5',
                      )}
                    >
                      {/* Row index */}
                      <td className="py-3 px-4 text-xs text-[var(--color-muted)] text-center font-medium">
                        {index + 1}
                      </td>

                      {/* Name, Guardian & Audit Badge */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-[var(--color-text)]">
                            {student.name}
                          </span>
                          <span className="text-[11px] text-[var(--color-muted)] sm:hidden">
                            ID: {student.studentId}
                          </span>
                          {/* Historical Audit indicator */}
                          {existingEntry?.updatedAt && (
                            <span className="text-[10px] text-[var(--color-muted)] flex items-center gap-1 mt-0.5">
                              <History className="size-3 text-[var(--color-primary)]" />
                              <span>
                                Edited {existingEntry.updatedAt.slice(0, 10)} by {existingEntry.updatedBy}
                                {existingEntry.previousStatus ? ` (previously ${existingEntry.previousStatus})` : ''}
                                {existingEntry.isSameDayEdit ? ' • Same-day' : ' • Lead Approved'}
                              </span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* ID */}
                      <td className="py-3 px-4 text-xs text-[var(--color-muted)] hidden sm:table-cell font-mono">
                        {student.studentId}
                      </td>

                      {/* Status Selector Radios */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                          {/* Present */}
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleStatusChange(student.id, 'present')}
                            aria-label={`Mark ${student.name} Present`}
                            className={cn(
                              'flex size-8 sm:size-9 items-center justify-center rounded-lg text-xs font-bold transition-all border',
                              currentStatus === 'present'
                                ? 'bg-[var(--color-success)] text-white border-[var(--color-success)] shadow-xs ring-2 ring-[var(--color-success)]/30'
                                : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-[var(--color-success)] hover:text-[var(--color-success)]',
                              !canEdit && 'opacity-50 cursor-not-allowed',
                            )}
                          >
                            P
                          </button>

                          {/* Absent */}
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleStatusChange(student.id, 'absent')}
                            aria-label={`Mark ${student.name} Absent`}
                            className={cn(
                              'flex size-8 sm:size-9 items-center justify-center rounded-lg text-xs font-bold transition-all border',
                              currentStatus === 'absent'
                                ? 'bg-[var(--color-error)] text-white border-[var(--color-error)] shadow-xs ring-2 ring-[var(--color-error)]/30'
                                : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-[var(--color-error)] hover:text-[var(--color-error)]',
                              !canEdit && 'opacity-50 cursor-not-allowed',
                            )}
                          >
                            A
                          </button>

                          {/* Late */}
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleStatusChange(student.id, 'late')}
                            aria-label={`Mark ${student.name} Late`}
                            className={cn(
                              'flex size-8 sm:size-9 items-center justify-center rounded-lg text-xs font-bold transition-all border',
                              currentStatus === 'late'
                                ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)] shadow-xs ring-2 ring-[var(--color-accent)]/30'
                                : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]',
                              !canEdit && 'opacity-50 cursor-not-allowed',
                            )}
                          >
                            L
                          </button>

                          {/* Excused */}
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleStatusChange(student.id, 'excused')}
                            aria-label={`Mark ${student.name} Excused`}
                            className={cn(
                              'flex size-8 sm:size-9 items-center justify-center rounded-lg text-xs font-bold transition-all border',
                              currentStatus === 'excused'
                                ? 'bg-[var(--color-info)] text-white border-[var(--color-info)] shadow-xs ring-2 ring-[var(--color-info)]/30'
                                : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-[var(--color-info)] hover:text-[var(--color-info)]',
                              !canEdit && 'opacity-50 cursor-not-allowed',
                            )}
                          >
                            E
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ─── Footer Save Controls ─── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-[var(--color-bg)] border-t border-[var(--color-border)]">
          <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <UserCheck className="size-4 text-[var(--color-primary)]" />
            <span>
              Recorded as: <strong className="text-[var(--color-text)]">{currentUser.name}</strong>
              {isPastDate && isLead && ' (School Lead Approved)'}
            </span>
            {markedCount < totalStudents && (
              <Badge variant="warning" className="ml-2 text-[10px]">
                {totalStudents - markedCount} unrecorded
              </Badge>
            )}
          </div>

          <Button
            type="button"
            disabled={!canEdit || markedCount === 0}
            onClick={handleSaveAttendance}
            className="w-full sm:w-auto bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium flex items-center justify-center gap-2"
          >
            <Save className="size-4" />
            <span>Save Attendance</span>
          </Button>
        </div>
      </Card>
    </div>
  )
}

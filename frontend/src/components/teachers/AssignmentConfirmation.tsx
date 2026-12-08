// Saarthi Teacher Assignment Confirmation Modal (T033)
// Cites: spec.md FR-100, FR-101, FR-102, FR-103, FR-104, FR-105, FR-106, data-model.md TeacherAssignment
// Validates staffing threshold impact, detects overlapping activity conflicts, and enforces School Lead override reason.

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { ExternalActivity } from '@/types/teacher'
import { calculateTeacherAvailability, detectTeacherConflict } from '@/lib/calculations'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { StaffingMeter } from '@/components/teachers/StaffingMeter'
import { AlertTriangle, ShieldAlert, CheckCircle2, Users, Calendar, MapPin } from 'lucide-react'
import { cn } from 'cn'

export interface AssignmentConfirmationProps {
  activity: ExternalActivity | null
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function AssignmentConfirmation({
  activity,
  isOpen,
  onClose,
  onSuccess,
}: AssignmentConfirmationProps) {
  const {
    teachers,
    teacherAttendance,
    leaves,
    activities,
    assignments,
    settings,
    currentUser,
    confirmTeacherAssignments,
  } = useSaarthi()

  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[] | null>(null)
  const [staffingOverrideReason, setStaffingOverrideReason] = useState('')
  const [conflictOverrideReason, setConflictOverrideReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isLead = currentUser.isAuthorisedSchoolLead

  // Activity dates map for availability calculation (confirmed activities only)
  const activityDatesMap = useMemo(() => {
    const map = new Map<string, { startDate: string; endDate: string }>()
    for (const act of activities) {
      if (act.status === 'confirmed') {
        map.set(act.id, { startDate: act.startDate, endDate: act.endDate })
      }
    }
    return map
  }, [activities])

  // Initialize selected teachers from existing assignment if any
  const initialAssignedIds = useMemo(() => {
    if (!activity) return []
    return activity.assignedTeacherIds || []
  }, [activity])

  // Active selection uses user edits once modified, otherwise initial assigned IDs
  const activeSelectedIds = selectedTeacherIds ?? initialAssignedIds

  // Check conflicts for each teacher across other confirmed activities (FR-106)
  const teacherConflictMap = useMemo(() => {
    const map = new Map<string, boolean>()
    if (!activity) return map

    for (const teacher of teachers) {
      const hasConflict = detectTeacherConflict(
        teacher.id,
        activity.startDate,
        activity.endDate,
        assignments.filter((a) => a.activityId !== activity.id),
        activityDatesMap,
      )
      map.set(teacher.id, hasConflict)
    }
    return map
  }, [activity, teachers, assignments, activityDatesMap])

  // Calculate live staffing impact across activity start date
  const startDayAttendance = useMemo(() => {
    if (!activity) return []
    return teacherAttendance[activity.startDate] || []
  }, [activity, teacherAttendance])

  const availabilityOnStartDate = useMemo(() => {
    if (!activity) return null
    return calculateTeacherAvailability(
      activity.startDate,
      teachers.length,
      startDayAttendance,
      leaves,
      assignments.filter((a) => a.activityId !== activity.id),
      activityDatesMap,
      settings,
    )
  }, [activity, teachers.length, startDayAttendance, leaves, assignments, activityDatesMap, settings])

  // Projected present teachers on-site
  const projectedPresentOnSite = availabilityOnStartDate
    ? Math.max(0, availabilityOnStartDate.presentOnSite - activeSelectedIds.length)
    : 0

  const hasStaffingWarning =
    projectedPresentOnSite < settings.minimumStaffingHeadcount && activeSelectedIds.length > 0

  const hasSelectedConflict = activeSelectedIds.some((id) => teacherConflictMap.get(id))

  if (!activity) return null

  // Permission guard: Only Authorised School Leads can confirm teacher assignments (FR-100)
  if (!isLead) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Permission Denied</DialogTitle>
            <DialogDescription>
              Only an Authorised School Lead may confirm teacher assignments or override staffing warnings (FR-100, FR-008).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  const handleToggleTeacher = (teacherId: string) => {
    setSelectedTeacherIds((prev) => {
      const current = prev ?? initialAssignedIds
      if (current.includes(teacherId)) {
        return current.filter((id) => id !== teacherId)
      } else {
        return [...current, teacherId]
      }
    })
    setError(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (activeSelectedIds.length === 0) {
      setError('Please select at least one teacher to assign to this activity.')
      return
    }

    // FR-104: If staffing warning triggered, require recorded override reason
    if (hasStaffingWarning && !staffingOverrideReason.trim()) {
      setError('Staffing warning triggered: A recorded override reason is mandatory to confirm (FR-104).')
      return
    }

    // FR-106: If scheduling conflict detected, require recorded override reason
    if (hasSelectedConflict && !conflictOverrideReason.trim()) {
      setError('Teacher scheduling conflict detected: A recorded conflict override reason is mandatory (FR-106).')
      return
    }

    const result = confirmTeacherAssignments(activity.id, activeSelectedIds, {
      staffingReason: hasStaffingWarning ? staffingOverrideReason.trim() : undefined,
      conflictReason: hasSelectedConflict ? conflictOverrideReason.trim() : undefined,
    })

    if (!result.success) {
      setError(result.warnings?.[0] || 'Unable to confirm teacher assignments.')
      return
    }

    setError(null)
    onSuccess?.()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[var(--color-primary)]">
              <Users className="size-5" />
              <DialogTitle>Confirm Teacher Assignments</DialogTitle>
            </div>
            <DialogDescription>
              Assign instructional faculty to <strong>{activity.title}</strong> by {activity.organisingInstitution}.
            </DialogDescription>
          </DialogHeader>

          {/* Activity summary card */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--color-text)]">{activity.title}</span>
              <Badge variant="outline" className="capitalize">
                {activity.status}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[var(--color-muted)]">
              <span className="flex items-center gap-1">
                <Calendar className="size-3" />
                {activity.startDate} to {activity.endDate}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="size-3" />
                {activity.location}
              </span>
            </div>
            <div className="text-[var(--color-muted)] italic">
              Purpose: {activity.purpose}
            </div>
          </div>

          {/* Live Staffing Meter */}
          <div>
            <div className="text-xs font-semibold text-[var(--color-text)] mb-1">
              Projected Staffing Headcount on Start Date ({activity.startDate})
            </div>
            <StaffingMeter
              date={activity.startDate}
              additionalDutyTeacherCount={activeSelectedIds.length}
            />
          </div>

          {/* Teacher Selection List */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text)] mb-2">
              <span>Select Faculty ({activeSelectedIds.length} selected)</span>
              <span className="text-[var(--color-muted)] font-normal">
                Click to select or unselect
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1">
              {teachers.map((teacher) => {
                const isSelected = activeSelectedIds.includes(teacher.id)
                const hasConflict = teacherConflictMap.get(teacher.id)

                return (
                  <button
                    key={teacher.id}
                    type="button"
                    onClick={() => handleToggleTeacher(teacher.id)}
                    className={cn(
                      'flex items-start justify-between p-2.5 rounded-lg border text-left transition-all text-xs',
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 font-medium'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-surface)]',
                    )}
                  >
                    <div>
                      <div className="font-semibold text-[var(--color-text)]">{teacher.name}</div>
                      <div className="text-[var(--color-muted)] text-[11px]">{teacher.subjects.join(', ')}</div>
                      {hasConflict && (
                        <div className="flex items-center gap-1 text-[var(--color-warning)] font-medium text-[10px] mt-1">
                          <AlertTriangle className="size-3 shrink-0" />
                          <span>Overlapping assignment conflict</span>
                        </div>
                      )}
                    </div>
                    {isSelected ? (
                      <CheckCircle2 className="size-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    ) : (
                      <div className="size-4 rounded-full border border-[var(--color-border)] shrink-0 mt-0.5" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Staffing Warning & Mandatory Override Input */}
          {hasStaffingWarning && (
            <div className="rounded-lg border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-[var(--color-error)] font-medium">
                <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Staffing Threshold Warning (FR-102):</strong> Confirming this assignment will drop on-site faculty ({projectedPresentOnSite}) below the minimum threshold ({settings.minimumStaffingHeadcount}).
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="staffing-override-reason" className="text-xs font-semibold text-[var(--color-text)]">
                  Mandatory Staffing Override Reason (FR-104) <span className="text-[var(--color-error)]">*</span>
                </label>
                <textarea
                  id="staffing-override-reason"
                  value={staffingOverrideReason}
                  onChange={(e) => setStaffingOverrideReason(e.target.value)}
                  placeholder="e.g. Substitute coverage arranged with physical education teachers; exams week with modified timetable."
                  rows={2}
                  required
                  className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
            </div>
          )}

          {/* Scheduling Conflict & Mandatory Override Input */}
          {hasSelectedConflict && (
            <div className="rounded-lg border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-[var(--color-warning)] font-medium">
                <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Scheduling Conflict Warning (FR-106):</strong> One or more selected teachers are already confirmed for an overlapping external activity.
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="conflict-override-reason" className="text-xs font-semibold text-[var(--color-text)]">
                  Mandatory Conflict Override Reason (FR-106) <span className="text-[var(--color-error)]">*</span>
                </label>
                <textarea
                  id="conflict-override-reason"
                  value={conflictOverrideReason}
                  onChange={(e) => setConflictOverrideReason(e.target.value)}
                  placeholder="e.g. Teacher will attend the morning session for Activity A and transition to Activity B in the afternoon; approved by School Lead."
                  rows={2}
                  required
                  className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs text-[var(--color-error)] font-medium p-2 rounded bg-[var(--color-error)]/10 border border-[var(--color-error)]/20">
              {error}
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" className="bg-[var(--color-primary)] text-white">
              Confirm Assignments
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

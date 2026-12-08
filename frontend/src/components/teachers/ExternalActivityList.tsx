// Saarthi External Activities List View (T036)
// Cites: spec.md FR-090, FR-091, FR-092, FR-100, FR-105, US4
// Displays Submitted / Confirmed external activities. Volunteers & School Leads can submit;
// only Authorised School Leads can confirm teacher assignments (view-only for volunteers & non-lead teachers).

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { ActivityStatus, ExternalActivity } from '@/types/teacher'
import { ActivitySubmissionDialog } from '@/components/teachers/ActivitySubmissionDialog'
import { AssignmentConfirmation } from '@/components/teachers/AssignmentConfirmation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  Briefcase,
  Plus,
  Search,
  Calendar,
  MapPin,
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Info,
  AlertTriangle,
} from 'lucide-react'
import { cn } from 'cn'

export interface ExternalActivityListProps {
  onOpenCalendar?: () => void
  className?: string
}

export function ExternalActivityList({ onOpenCalendar, className }: ExternalActivityListProps) {
  const { activities, teachers, assignments, currentUser } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead
  const canSubmit = isVolunteer || isLead

  const [statusFilter, setStatusFilter] = useState<'all' | ActivityStatus>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false)
  const [selectedActivityForAssignment, setSelectedActivityForAssignment] =
    useState<ExternalActivity | null>(null)
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null)

  const teacherMap = useMemo(() => {
    return new Map(teachers.map((t) => [t.id, t]))
  }, [teachers])

  const counts = useMemo(() => {
    const submitted = activities.filter((a) => a.status === 'submitted').length
    const confirmed = activities.filter((a) => a.status === 'confirmed').length
    const cancelled = activities.filter((a) => a.status === 'cancelled').length
    return { all: activities.length, submitted, confirmed, cancelled }
  }, [activities])

  const filteredActivities = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return activities.filter((activity) => {
      if (statusFilter !== 'all' && activity.status !== statusFilter) {
        return false
      }
      if (query) {
        const matchesTitle = activity.title.toLowerCase().includes(query)
        const matchesOrg = activity.organisingInstitution.toLowerCase().includes(query)
        const matchesLoc = activity.location.toLowerCase().includes(query)
        const matchesPurpose = activity.purpose.toLowerCase().includes(query)
        const matchesSubmitter = activity.submittedBy.toLowerCase().includes(query)
        if (!matchesTitle && !matchesOrg && !matchesLoc && !matchesPurpose && !matchesSubmitter) {
          return false
        }
      }
      return true
    })
  }, [activities, statusFilter, searchQuery])

  const renderStatusBadge = (status: ActivityStatus) => {
    switch (status) {
      case 'submitted':
        return (
          <Badge variant="warning" className="text-xs flex items-center gap-1">
            <Clock className="size-3" aria-hidden="true" />
            <span>Submitted</span>
          </Badge>
        )
      case 'confirmed':
        return (
          <Badge variant="success" className="text-xs flex items-center gap-1">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Confirmed</span>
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
            <Briefcase className="size-6 text-[var(--color-primary)]" aria-hidden="true" />
            <span>External Duties & Activity Announcements</span>
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            {isVolunteer
              ? 'Submit partner activity announcements and track confirmed teacher assignments.'
              : isLead
                ? 'Review partner announcements, monitor staffing thresholds, and confirm teacher assignments.'
                : 'View submitted external announcements and confirmed faculty assignments.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCalendar && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCalendar}
              className="flex items-center gap-1.5"
            >
              <Calendar className="size-4" aria-hidden="true" />
              <span>Activity Calendar</span>
            </Button>
          )}
          {canSubmit && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setFeedbackBanner(null)
                setIsSubmitDialogOpen(true)
              }}
              className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white flex items-center gap-1.5"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Submit Activity</span>
            </Button>
          )}
        </div>
      </div>

      {/* ─── Role Governance Notice ─── */}
      {isVolunteer && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--color-info)]/30 bg-[var(--color-info)]/5 p-3.5 text-xs sm:text-sm text-[var(--color-text)]">
          <Info className="size-5 text-[var(--color-info)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Volunteer Coordination Mode:</strong> You can submit external activity announcements and view confirmed teacher rosters. Confirming school teacher assignments is restricted strictly to Authorised School Leads (FR-100).
          </div>
        </div>
      )}

      {!isVolunteer && !isLead && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-xs sm:text-sm text-[var(--color-muted)]">
          <Info className="size-5 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>View-Only Access:</strong> Confirming external duty assignments and overriding staffing warnings requires an Authorised School Lead account (FR-005, FR-100).
          </div>
        </div>
      )}

      {/* ─── Feedback Banner ─── */}
      {feedbackBanner && (
        <div
          className="flex items-center gap-2.5 rounded-xl border border-[var(--color-success)]/30 bg-[var(--color-success)]/10 p-3.5 text-xs sm:text-sm text-[var(--color-success)]"
          role="status"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {/* ─── Filter & Search Bar ─── */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter activities by status">
            {(
              [
                { key: 'all', label: `All (${counts.all})` },
                { key: 'submitted', label: `Submitted (${counts.submitted})` },
                { key: 'confirmed', label: `Confirmed (${counts.confirmed})` },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.key}
                type="button"
                variant={statusFilter === tab.key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(tab.key)}
                className="text-xs h-8"
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 size-4 text-[var(--color-muted)]" aria-hidden="true" />
              <Input
                aria-label="Search external activities"
                placeholder="Search title, NGO, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs h-9"
              />
            </div>

            <div className="w-full sm:w-40">
              <Select
                aria-label="Filter by activity status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | ActivityStatus)}
                className="text-xs h-9"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </div>
          </div>
        </div>
      </Card>

      {/* ─── Activities List ─── */}
      {filteredActivities.length === 0 ? (
        <Card className="p-10 text-center text-sm text-[var(--color-muted)]">
          No external activity announcements match your current filters.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredActivities.map((activity) => {
            const assignedTeachers = activity.assignedTeacherIds
              .map((id) => teacherMap.get(id))
              .filter((t): t is NonNullable<typeof t> => Boolean(t))

            const activityAssignments = assignments.filter((a) => a.activityId === activity.id)
            const staffingOverrideNote = activityAssignments.find(
              (a) => a.hasStaffingWarningOverride && a.staffingOverrideReason,
            )?.staffingOverrideReason
            const conflictOverrideNote = activityAssignments.find(
              (a) => a.hasConflictOverride && a.conflictOverrideReason,
            )?.conflictOverrideReason

            return (
              <Card key={activity.id} className="p-5 flex flex-col gap-4 border-[var(--color-border)]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[var(--color-text)]">
                        {activity.title}
                      </h2>
                      {renderStatusBadge(activity.status)}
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
                  </div>

                  {/* Lead-only Assignment CTA (FR-100) */}
                  {isLead && activity.status !== 'cancelled' && (
                    <Button
                      type="button"
                      size="sm"
                      variant={activity.status === 'submitted' ? 'default' : 'outline'}
                      onClick={() => {
                        setFeedbackBanner(null)
                        setSelectedActivityForAssignment(activity)
                      }}
                      className={cn(
                        'shrink-0 text-xs flex items-center gap-1.5',
                        activity.status === 'submitted' &&
                          'bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white',
                      )}
                    >
                      <ShieldCheck className="size-3.5" aria-hidden="true" />
                      <span>
                        {activity.status === 'submitted'
                          ? 'Confirm Assignments'
                          : 'Update Assignments'}
                      </span>
                    </Button>
                  )}
                </div>

                <p className="text-sm text-[var(--color-text)] leading-relaxed">
                  {activity.purpose}
                </p>

                {/* Confirmed Teachers or Pending Explanation */}
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 flex flex-col gap-2">
                  {activity.status === 'confirmed' ? (
                    <>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)]">
                        <Users className="size-3.5 text-[var(--color-success)]" aria-hidden="true" />
                        <span>Confirmed Assigned Teachers ({assignedTeachers.length})</span>
                      </div>
                      {assignedTeachers.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {assignedTeachers.map((teacher) => (
                            <Badge key={teacher.id} variant="outline" className="text-xs bg-white">
                              {teacher.name} ({teacher.subjects[0] || 'Faculty'})
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--color-muted)]">
                          Confirmed with no assigned teachers listed.
                        </p>
                      )}

                      {/* Override audit notes for staff (Scenario 3 step 11, FR-105, FR-106) */}
                      {!isVolunteer && (staffingOverrideNote || conflictOverrideNote) && (
                        <div className="mt-1 pt-2 border-t border-[var(--color-border)] space-y-1 text-xs">
                          {staffingOverrideNote && (
                            <div className="flex items-start gap-1.5 text-[var(--color-error)]">
                              <AlertTriangle className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>
                                <strong>Staffing Override Reason:</strong> {staffingOverrideNote}
                              </span>
                            </div>
                          )}
                          {conflictOverrideNote && (
                            <div className="flex items-start gap-1.5 text-[var(--color-text)]">
                              <AlertTriangle className="size-3.5 text-[var(--color-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>
                                <strong>Conflict Override Reason:</strong> {conflictOverrideNote}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-muted)]">
                      <span>
                        {activity.status === 'submitted'
                          ? 'Pending School Lead review — no teachers assigned yet (FR-092).'
                          : 'This activity has been cancelled.'}
                      </span>
                      {isVolunteer && activity.status === 'submitted' && (
                        <Badge variant="muted" className="text-[10px]">
                          Lead Approval Required
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-muted)]">
                  <span>
                    Submitted by <strong className="text-[var(--color-text)]">{activity.submittedBy}</strong>
                  </span>
                  <span>Logged: {activity.submittedAt.slice(0, 10)}</span>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* ─── Submit Activity Modal (T035) ─── */}
      <ActivitySubmissionDialog
        isOpen={isSubmitDialogOpen}
        onClose={() => setIsSubmitDialogOpen(false)}
        onSuccess={(submittedTitle) =>
          setFeedbackBanner(
            `Announcement "${submittedTitle}" saved with status Submitted. Zero teachers were auto-assigned.`,
          )
        }
      />

      {/* ─── Lead Assignment Confirmation Modal (T033) ─── */}
      <AssignmentConfirmation
        key={selectedActivityForAssignment?.id ?? 'none'}
        activity={selectedActivityForAssignment}
        isOpen={Boolean(selectedActivityForAssignment)}
        onClose={() => setSelectedActivityForAssignment(null)}
        onSuccess={() => {
          if (selectedActivityForAssignment) {
            setFeedbackBanner(
              `Teacher assignments confirmed for "${selectedActivityForAssignment.title}".`,
            )
          }
        }}
      />
    </div>
  )
}

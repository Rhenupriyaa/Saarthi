// Saarthi Comprehensive Student Profile & Chronological Welfare Timeline (T027)
// Cites: spec.md FR-012, FR-042, FR-052, FR-053, SC-004, Constitution Principle II & VIII

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { AccessDenied } from '@/components/common/AccessDenied'
import { IrregularAttendanceBadge } from '@/components/students/IrregularAttendanceBadge'
import { DropoutDialog } from '@/components/students/DropoutDialog'
import { UpdateDropoutReasonDialog } from '@/components/students/UpdateDropoutReasonDialog'
import { ReEnrolmentDialog } from '@/components/students/ReEnrolmentDialog'
import { FollowUpDialog } from '@/components/students/FollowUpDialog'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { DropoutRecord, StudentAttendanceStatus } from '@/types/student'
import { DROPOUT_REASONS, VERIFICATION_STATUSES } from '@/components/students/DropoutDialog'
import { getChronologicallyLatestDropout } from '@/lib/calculations'
import {
  GraduationCap,
  Calendar,
  User,
  Phone,
  ArrowLeft,
  UserX,
  History,
  PhoneCall,
  CheckCircle2,
} from 'lucide-react'
import { cn } from 'cn'

export interface StudentProfileProps {
  studentId: string
  onBack: () => void
  backLabel?: string
  className?: string
}

type TimelineEventType =
  | 'attendance'
  | 'dropout'
  | 'dropout-audit'
  | 'follow-up'
  | 're-enrolment'

const ATTENDANCE_LABELS: Record<StudentAttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  excused: 'Excused absence',
}

interface TimelineEvent {
  id: string
  type: TimelineEventType
  date: string // YYYY-MM-DD shown to the reader
  sortKey: string
  title: string
  dropoutRecord?: DropoutRecord
  subtitle?: string
  actor: string
  details?: string
  badgeText?: string
  badgeVariant?: 'default' | 'risk' | 'success' | 'warning' | 'info' | 'outline' | 'muted'
}

export function StudentProfile({
  studentId,
  onBack,
  backLabel = 'Back to Student Directory',
  className,
}: StudentProfileProps) {
  const { currentUser, students, studentAttendance } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Dialog states
  const [isDropoutDialogOpen, setIsDropoutDialogOpen] = useState(false)
  const [isUpdateReasonDialogOpen, setIsUpdateReasonDialogOpen] = useState(false)
  const [isReEnrolmentDialogOpen, setIsReEnrolmentDialogOpen] = useState(false)
  const [isFollowUpDialogOpen, setIsFollowUpDialogOpen] = useState(false)
  const [targetDropoutRecord, setTargetDropoutRecord] = useState<DropoutRecord | null>(null)

  // Find student
  const student = useMemo(() => {
    return students.find((s) => s.id === studentId) || null
  }, [students, studentId])

  // Permission check
  const isAuthorisedForStudent = useMemo(() => {
    if (!student) return false
    if (isVolunteer) return false
    if (isLead) return true
    if (currentUser.assignedClasses.length === 0) return true
    return currentUser.assignedClasses.includes(`${student.class}-${student.section}`)
  }, [student, isVolunteer, isLead, currentUser.assignedClasses])

  // Attendance stats for this student
  const studentAttendanceStats = useMemo(() => {
    if (!student) return { totalRecorded: 0, present: 0, absent: 0, rate: 100 }
    const allEntries = Object.values(studentAttendance).flat()
    const studentEntries = allEntries.filter((e) => e.studentId === student.id)
    const totalRecorded = studentEntries.length
    const present = studentEntries.filter((e) => e.status === 'present').length
    const absent = studentEntries.filter((e) => e.status === 'absent' || e.status === 'excused').length
    const rate = totalRecorded > 0 ? Math.round((present / totalRecorded) * 100) : 100

    return { totalRecorded, present, absent, rate }
  }, [student, studentAttendance])

  // Unified Multi-Cycle Chronological Timeline (SC-004)
  const timelineEvents = useMemo(() => {
    if (!student) return []

    const events: TimelineEvent[] = []

    const reasonLabelFor = (value: string) =>
      DROPOUT_REASONS.find((reason) => reason.value === value)?.label || value
    const verificationLabelFor = (value: string) =>
      VERIFICATION_STATUSES.find((status) => status.value === value)?.label || value

    for (const entries of Object.values(studentAttendance)) {
      for (const entry of entries) {
        if (entry.studentId !== student.id) continue
        const statusLabel = ATTENDANCE_LABELS[entry.status]
        events.push({
          id: `att-${entry.id}`,
          type: 'attendance',
          date: entry.date,
          sortKey: `${entry.date}T00:00:00`,
          title: `Attendance recorded: ${statusLabel}`,
          subtitle: entry.previousStatus
            ? `Previous status: ${ATTENDANCE_LABELS[entry.previousStatus]}`
            : undefined,
          actor: entry.updatedBy || entry.recordedBy,
          details: entry.updatedAt
            ? `Attendance edit recorded at ${entry.updatedAt}`
            : undefined,
          badgeText: statusLabel,
          badgeVariant:
            entry.status === 'absent' || entry.status === 'excused'
              ? 'warning'
              : entry.status === 'late'
                ? 'info'
                : 'success',
        })
      }
    }

    // 1. Dropout records and their audit history
    for (const dropout of student.dropouts) {
      const reasonLabel = reasonLabelFor(dropout.reasonCategory)
      const verifLabel = verificationLabelFor(dropout.verificationStatus)

      events.push({
        id: `do-${dropout.id}`,
        type: 'dropout',
        date: dropout.dropoutDate,
        sortKey: `${dropout.dropoutDate}T12:00:00`,
        title: `Recorded Dropout Event (${reasonLabel})`,
        subtitle: `Verification: ${verifLabel}`,
        actor: dropout.recordedBy,
        details: dropout.notes,
        badgeText: 'Dropout',
        badgeVariant: 'risk',
        dropoutRecord: dropout,
      })

      for (const audit of dropout.auditHistory) {
        const prevLabel = reasonLabelFor(audit.previousReason)
        const newLabel = reasonLabelFor(audit.updatedReason)
        const prevVerification = verificationLabelFor(audit.previousVerification)
        const nextVerification = verificationLabelFor(audit.updatedVerification)

        events.push({
          id: `audit-${audit.id}`,
          type: 'dropout-audit',
          date: audit.changedAt.slice(0, 10),
          sortKey: audit.changedAt,
          title: `Reason updated: ${prevLabel} → ${newLabel}`,
          subtitle: `Verification: ${prevVerification} → ${nextVerification}`,
          actor: audit.changedBy,
          details: audit.notes,
          badgeText: 'Audit log',
          badgeVariant: 'warning',
        })
      }
    }

    // 2. Follow-up interventions
    for (const fu of student.followUps) {
      const linkedDropout = fu.dropoutRecordId
        ? student.dropouts.find((dropout) => dropout.id === fu.dropoutRecordId)
        : undefined
      const linkLabel =
        fu.promptedBy === 'irregular-attendance'
          ? 'Linked to irregular attendance alert'
          : linkedDropout
            ? `Linked to dropout on ${linkedDropout.dropoutDate}`
            : fu.dropoutRecordId
              ? 'Linked to a dropout record'
              : 'No prompt recorded'
      events.push({
        id: `fu-${fu.id}`,
        type: 'follow-up',
        date: fu.date,
        sortKey: `${fu.date}T15:00:00`,
        title: `Staff Follow-up: ${fu.actionTaken}`,
        subtitle: `Outcome: ${fu.outcome}. ${linkLabel}`,
        actor: fu.responsibleStaff,
        details: fu.notes,
        badgeText: 'Follow-up',
        badgeVariant: fu.outcome === 'pending' ? 'warning' : 'outline',
      })
    }

    // 3. Re-enrolment events
    for (const re of student.reEnrolments) {
      events.push({
        id: `re-${re.id}`,
        type: 're-enrolment',
        date: re.reEnrolmentDate,
        sortKey: `${re.reEnrolmentDate}T18:00:00`,
        title: `Formal Student Re-Enrolment into Class ${student.class}-${student.section}`,
        actor: re.recordedBy,
        details: re.notes,
        badgeText: 'Re-enrolled',
        badgeVariant: 'success',
      })
    }

    // Sort descending chronologically
    return events.sort((a, b) => b.sortKey.localeCompare(a.sortKey))
  }, [student, studentAttendance])

  // ─── Volunteer & Privacy Boundaries (Principle VIII & SC-007) ───
  if (isVolunteer) {
    return (
      <AccessDenied
        title="Student Profile Restricted"
        message="Educational Volunteers have access to aggregate school statistics only. Individual student profiles and multi-cycle welfare timelines are confidential to authorised school teachers."
        onReturnHome={onBack}
      />
    )
  }

  if (!student || !isAuthorisedForStudent) {
    return (
      <AccessDenied
        title="Access Restricted"
        message="You are not authorized to view this student profile or the student does not belong to your assigned classrooms."
        onReturnHome={onBack}
      />
    )
  }

  const latestDropout = getChronologicallyLatestDropout(student.dropouts)

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {/* ─── Top Bar: Navigation & Action Buttons ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBack}
          className="w-fit flex items-center gap-1.5"
        >
          <ArrowLeft className="size-4" />
          <span>{backLabel}</span>
        </Button>

        {/* Action CTAs */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Follow-up button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsFollowUpDialogOpen(true)}
            className="flex items-center gap-1.5"
          >
            <PhoneCall className="size-4 text-[var(--color-primary)]" />
            <span>Log Follow-up</span>
          </Button>

          {/* Record Dropout (Lead Only, when currently enrolled) */}
          {isLead && student.enrolmentStatus === 'enrolled' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDropoutDialogOpen(true)}
              className="text-[var(--color-error)] border-[var(--color-error)]/30 hover:bg-[var(--color-error)]/10 flex items-center gap-1.5"
            >
              <UserX className="size-4" />
              <span>Record Dropout</span>
            </Button>
          )}

          {/* Update Reason (Lead Only, when dropped out) */}
          {isLead && student.enrolmentStatus === 'dropped-out' && latestDropout && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setTargetDropoutRecord(latestDropout)
                setIsUpdateReasonDialogOpen(true)
              }}
              className="flex items-center gap-1.5"
            >
              <History className="size-4" />
              <span>Update Reason</span>
            </Button>
          )}

          {/* Re-enrol Student (Lead Only, when dropped out) */}
          {isLead && student.enrolmentStatus === 'dropped-out' && (
            <Button
              type="button"
              size="sm"
              onClick={() => setIsReEnrolmentDialogOpen(true)}
              className="bg-[var(--color-success)] hover:bg-[var(--color-success)]/90 text-white font-medium flex items-center gap-1.5"
            >
              <CheckCircle2 className="size-4" />
              <span>Re-enrol Student</span>
            </Button>
          )}
        </div>
      </div>

      {/* ─── Student Profile Overview Card ─── */}
      <Card className="p-6 border-[var(--color-border)]">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-white shadow-xs shrink-0">
              <GraduationCap className="size-7" />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text)]">
                  {student.name}
                </h1>
                <Badge
                  variant={
                    student.enrolmentStatus === 'enrolled'
                      ? 'success'
                      : student.enrolmentStatus === 'dropped-out'
                        ? 'risk'
                        : 'info'
                  }
                  className="capitalize font-semibold text-xs"
                >
                  {student.enrolmentStatus}
                </Badge>
                <IrregularAttendanceBadge studentId={student.id} showCounts />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)] mt-1">
                <span>
                  Roll / ID: <strong className="text-[var(--color-text)] font-mono">{student.studentId}</strong>
                </span>
                <span>•</span>
                <span>
                  Class: <strong className="text-[var(--color-text)]">{student.class}-{student.section}</strong>
                </span>
                <span>•</span>
                <span>Gender: <strong className="text-[var(--color-text)]">{student.gender}</strong></span>
                <span>•</span>
                <span>DOB: <strong className="text-[var(--color-text)]">{student.dob}</strong></span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)] mt-1 border-t border-[var(--color-border)] pt-2">
                <span className="flex items-center gap-1">
                  <User className="size-3.5" />
                  Guardian: <strong className="text-[var(--color-text)]">{student.guardianName}</strong>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Phone className="size-3.5" />
                  Contact: <strong className="text-[var(--color-text)]">{student.contactNumber}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* ─── Metric Cards Grid ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase text-[var(--color-muted)] block mb-1">
            Attendance Rate
          </span>
          <span className="text-xl sm:text-2xl font-bold text-[var(--color-primary)]">
            {studentAttendanceStats.rate}%
          </span>
          <span className="text-[10px] text-[var(--color-muted)] block mt-0.5">
            {studentAttendanceStats.present} present of {studentAttendanceStats.totalRecorded} records
          </span>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase text-[var(--color-muted)] block mb-1">
            Absence Count
          </span>
          <span className="text-xl sm:text-2xl font-bold text-[var(--color-error)]">
            {studentAttendanceStats.absent}
          </span>
          <span className="text-[10px] text-[var(--color-muted)] block mt-0.5">
            Includes excused absences
          </span>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase text-[var(--color-muted)] block mb-1">
            Dropout Cycles
          </span>
          <span className="text-xl sm:text-2xl font-bold text-[var(--color-text)]">
            {student.dropouts.length}
          </span>
          <span className="text-[10px] text-[var(--color-muted)] block mt-0.5">
            {student.reEnrolments.length} re-enrolment events
          </span>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase text-[var(--color-muted)] block mb-1">
            Follow-up Actions
          </span>
          <span className="text-xl sm:text-2xl font-bold text-[var(--color-success)]">
            {student.followUps.length}
          </span>
          <span className="text-[10px] text-[var(--color-muted)] block mt-0.5">
            Logged interventions
          </span>
        </div>
      </div>

      {/* ─── Multi-Cycle Unified Chronological Timeline (SC-004) ─── */}
      <Card className="p-6 border-[var(--color-border)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4 mb-6">
          <div className="flex items-center gap-2">
            <History className="size-5 text-[var(--color-primary)]" />
            <h2 className="text-base font-bold text-[var(--color-text)]">
              Unified Chronological Welfare Timeline
            </h2>
          </div>
          <span className="text-xs text-[var(--color-muted)]">
            {timelineEvents.length} chronological event{timelineEvents.length !== 1 ? 's' : ''}
          </span>
        </div>

        {timelineEvents.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--color-muted)]">
            No attendance, dropout, follow-up, or re-enrolment events recorded yet for this student.
          </div>
        ) : (
          <div className="relative border-l-2 border-[var(--color-border)] ml-4 pl-6 space-y-8">
            {timelineEvents.map((event) => {
              return (
                <div key={event.id} className="relative group">
                  {/* Timeline Node Bullet */}
                  <div
                    className={cn(
                      'absolute -left-[31px] top-1 size-4 rounded-full border-2 border-white',
                      event.type === 'attendance' && 'bg-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20',
                      event.type === 'dropout' && 'bg-[var(--color-error)] ring-2 ring-[var(--color-error)]/20',
                      event.type === 'dropout-audit' && 'bg-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/20',
                      event.type === 'follow-up' && 'bg-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20',
                      event.type === 're-enrolment' && 'bg-[var(--color-success)] ring-2 ring-[var(--color-success)]/20',
                    )}
                  />

                  {/* Event Content Card */}
                  <div className="flex flex-col gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--color-text)]">
                          {event.title}
                        </span>
                        {event.badgeText && (
                          <Badge variant={event.badgeVariant} className="text-[10px]">
                            {event.badgeText}
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-[var(--color-muted)] flex items-center gap-1">
                        <Calendar className="size-3" />
                        <span>{event.date}</span>
                      </span>
                    </div>

                    {event.subtitle && (
                      <p className="text-xs text-[var(--color-muted)] font-medium">
                        {event.subtitle}
                      </p>
                    )}

                    {event.details && (
                      <p className="text-xs text-[var(--color-text)] bg-white p-2.5 rounded-lg border border-[var(--color-border)] mt-1">
                        "{event.details}"
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1 text-[11px] text-[var(--color-muted)]">
                        <span>Recorded by:</span>
                        <strong className="text-[var(--color-text)]">{event.actor}</strong>
                      </div>
                      {isLead && event.type === 'dropout' && event.dropoutRecord && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => {
                            setTargetDropoutRecord(event.dropoutRecord ?? null)
                            setIsUpdateReasonDialogOpen(true)
                          }}
                        >
                          Update this reason
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* ─── Dialogs ─── */}
      <DropoutDialog
        student={student}
        isOpen={isDropoutDialogOpen}
        onClose={() => setIsDropoutDialogOpen(false)}
      />

      <UpdateDropoutReasonDialog
        student={student}
        dropoutRecord={targetDropoutRecord}
        isOpen={isUpdateReasonDialogOpen}
        onClose={() => {
          setIsUpdateReasonDialogOpen(false)
          setTargetDropoutRecord(null)
        }}
      />

      <ReEnrolmentDialog
        student={student}
        isOpen={isReEnrolmentDialogOpen}
        onClose={() => setIsReEnrolmentDialogOpen(false)}
      />

      <FollowUpDialog
        student={student}
        isOpen={isFollowUpDialogOpen}
        onClose={() => setIsFollowUpDialogOpen(false)}
      />
    </div>
  )
}

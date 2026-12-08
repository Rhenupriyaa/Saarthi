// Saarthi Record Follow-Up Modal Dialog (T024)
// Cites: spec.md FR-040, FR-041, data-model.md FollowUpRecord, Constitution Principle II & VIII

import { useEffect, useMemo, useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { Student, FollowUpOutcome } from '@/types/student'
import { calculateStudentAbsenceAlert, getTodayDateString } from '@/lib/calculations'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { PhoneCall, Calendar, CheckCircle2 } from 'lucide-react'
import { DROPOUT_REASONS } from '@/components/students/DropoutDialog'

export interface FollowUpDialogProps {
  student: Student | null
  dropoutRecordId?: string
  isOpen: boolean
  onClose: () => void
}

export const FOLLOW_UP_OUTCOMES: { value: FollowUpOutcome; label: string }[] = [
  { value: 'pending', label: 'Pending (In Progress / Scheduled)' },
  { value: 'contacted-rejoining', label: 'Contacted — Willing to Rejoin School' },
  { value: 'contacted-resistant', label: 'Contacted — Family / Student Resistant' },
  { value: 'unreachable', label: 'Unreachable (Phone disconnected / address vacant)' },
  { value: 'resolved', label: 'Resolved (Issue Addressed)' },
]

export function FollowUpDialog({
  student,
  dropoutRecordId,
  isOpen,
  onClose,
}: FollowUpDialogProps) {
  const { currentUser, recordFollowUp, studentAttendance, settings } = useSaarthi()

  const [date, setDate] = useState<string>(() => getTodayDateString())
  const [responsibleStaff, setResponsibleStaff] = useState<string>(currentUser.name)
  const [actionTaken, setActionTaken] = useState<string>('')
  const [outcome, setOutcome] = useState<FollowUpOutcome>('pending')
  const [notes, setNotes] = useState<string>('')
  const [association, setAssociation] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  const hasIrregularAlert = useMemo(() => {
    if (!student) return false
    const entries = Object.values(studentAttendance).flat()
    return calculateStudentAbsenceAlert(student.id, entries, settings).hasAlert
  }, [student, studentAttendance, settings])

  const associationOptions = useMemo(() => {
    if (!student) return []
    const dropoutOptions = student.dropouts.map((dropout) => {
      const reasonLabel =
        DROPOUT_REASONS.find((reason) => reason.value === dropout.reasonCategory)?.label ||
        dropout.reasonCategory
      return {
        value: `dropout:${dropout.id}`,
        label: `Dropout on ${dropout.dropoutDate} (${reasonLabel})`,
      }
    })
    if (hasIrregularAlert) {
      dropoutOptions.push({
        value: 'irregular-attendance',
        label: 'Irregular attendance alert',
      })
    }
    return dropoutOptions
  }, [student, hasIrregularAlert])

  useEffect(() => {
    if (!isOpen) return
    setDate(getTodayDateString())
    setResponsibleStaff(currentUser.name)
    setActionTaken('')
    setOutcome('pending')
    setNotes('')
    setError(null)
    const preset =
      dropoutRecordId && student?.dropouts.some((dropout) => dropout.id === dropoutRecordId)
        ? `dropout:${dropoutRecordId}`
        : ''
    setAssociation(preset)
  }, [isOpen, dropoutRecordId, student, currentUser.name])

  if (!student) return null

  // Volunteers cannot record or access individual follow-ups
  if (currentUser.category === 'volunteer') return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!actionTaken.trim()) {
      setError('Please describe the action taken or planned for this follow-up.')
      return
    }

    if (!responsibleStaff.trim()) {
      setError('Please provide the responsible staff member name.')
      return
    }

    if (!association) {
      setError('Choose the dropout or irregular-attendance alert this follow-up is about. It is not attached automatically.')
      return
    }

    const promptedBy = association === 'irregular-attendance' ? 'irregular-attendance' : 'dropout'
    const linkedDropoutId = promptedBy === 'dropout' ? association.slice('dropout:'.length) : undefined

    const result = recordFollowUp(student.id, {
      promptedBy,
      dropoutRecordId: linkedDropoutId,
      date,
      responsibleStaff: responsibleStaff.trim(),
      actionTaken: actionTaken.trim(),
      outcome,
      notes: notes.trim() || undefined,
    })
    if (!result.success) {
      setError(result.error)
      return
    }

    // Reset and close
    setError(null)
    setActionTaken('')
    setNotes('')
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[var(--color-primary)]">
              <PhoneCall className="size-5" aria-hidden="true" />
              <DialogTitle>Record Student Follow-up Action</DialogTitle>
            </div>
            <DialogDescription>
              Log an intervention, home visit, or guardian counseling record for <strong>{student.name}</strong> (Class {student.class}-{student.section}).
            </DialogDescription>
          </DialogHeader>

          {error && (
            <p className="text-xs text-[var(--color-error)] font-medium" role="alert">
              {error}
            </p>
          )}

          {associationOptions.length === 0 ? (
            <p className="text-xs text-[var(--color-error)]" role="alert">
              There is no dropout record and no active irregular-attendance alert to attach this follow-up to.
            </p>
          ) : (
            <Select
              id="follow-up-association"
              label="This follow-up responds to:"
              required
              value={association}
              onChange={(e) => setAssociation(e.target.value)}
              options={[{ value: '', label: 'Select a dropout or attendance alert' }, ...associationOptions]}
            />
          )}

          {/* Follow-up Date */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="follow-up-date"
              className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1"
            >
              <Calendar className="size-3.5" />
              <span>Follow-up Date:</span>
            </label>
            <input
              id="follow-up-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-1 text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            />
          </div>

          {/* Responsible Staff */}
          <Input
            id="responsible-staff"
            label="Responsible Staff Member:"
            required
            value={responsibleStaff}
            onChange={(e) => setResponsibleStaff(e.target.value)}
            placeholder="e.g. Ms. Kavitha Nair"
          />

          {/* Action Taken */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="action-taken"
              className="text-xs font-semibold text-[var(--color-text)]"
            >
              Action Taken / Intervention Details:
            </label>
            <textarea
              id="action-taken"
              rows={3}
              required
              value={actionTaken}
              onChange={(e) => setActionTaken(e.target.value)}
              placeholder="e.g. Conducted home visit with student's parents to discuss attendance concerns and academic support options."
              className="w-full rounded-lg border border-[var(--color-border)] bg-white p-2.5 text-xs sm:text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] placeholder:text-[var(--color-muted)] resize-none"
            />
          </div>

          {/* Outcome */}
          <Select
            id="follow-up-outcome"
            label="Current Outcome:"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as FollowUpOutcome)}
            options={FOLLOW_UP_OUTCOMES}
          />

          {/* Additional Notes */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="follow-up-notes"
              className="text-xs font-semibold text-[var(--color-text)]"
            >
              Next Steps / Additional Notes (Optional):
            </label>
            <textarea
              id="follow-up-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Parent promised student will return on Monday. Check attendance then."
              className="w-full rounded-lg border border-[var(--color-border)] bg-white p-2.5 text-xs sm:text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] placeholder:text-[var(--color-muted)] resize-none"
            />
          </div>

          <DialogFooter className="mt-2 flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium flex items-center gap-1.5"
            >
              <CheckCircle2 className="size-4" />
              <span>Save Follow-up Record</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

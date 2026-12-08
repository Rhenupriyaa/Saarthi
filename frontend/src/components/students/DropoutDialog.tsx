// Saarthi Record Dropout Dialog Modal (T022)
// Cites: spec.md FR-006, FR-030, FR-031, FR-032, FR-033, data-model.md DropoutRecord

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { Student, DropoutReasonCategory, VerificationStatus } from '@/types/student'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { getTodayDateString } from '@/lib/calculations'
import { AlertCircle, UserX, Calendar, FileText } from 'lucide-react'

export interface DropoutDialogProps {
  student: Student | null
  isOpen: boolean
  onClose: () => void
}

export const DROPOUT_REASONS: { value: DropoutReasonCategory; label: string }[] = [
  { value: 'unknown', label: 'Unknown (Pending Initial Inquiry)' },
  { value: 'financial-difficulties', label: 'Financial Difficulties' },
  { value: 'family-problems', label: 'Family Problems' },
  { value: 'child-labour', label: 'Child Labour or Employment' },
  { value: 'migration-relocation', label: 'Migration or Relocation' },
  { value: 'lack-parental-support', label: 'Lack of Parental Support' },
  { value: 'health-issues', label: 'Health Issues' },
  { value: 'transport-access', label: 'Transport or Access Difficulties' },
  { value: 'early-marriage', label: 'Early Marriage' },
  { value: 'academic-difficulties', label: 'Academic Difficulties' },
  { value: 'disengagement', label: 'Disengagement or Lack of Interest' },
  { value: 'other', label: 'Other (Specify in Notes)' },
]

export const VERIFICATION_STATUSES: { value: VerificationStatus; label: string }[] = [
  { value: 'reported', label: 'Reported (Initial Notice Received)' },
  { value: 'under-follow-up', label: 'Under Follow-up (Investigation Ongoing)' },
  { value: 'verified', label: 'Verified (Confirmed by School Staff)' },
  { value: 'unknown', label: 'Unknown' },
]

export function DropoutDialog({ student, isOpen, onClose }: DropoutDialogProps) {
  const { currentUser, recordDropout } = useSaarthi()

  const [dropoutDate, setDropoutDate] = useState<string>(() => getTodayDateString())
  const [reasonCategory, setReasonCategory] = useState<DropoutReasonCategory>('unknown')
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('reported')
  const [notes, setNotes] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  if (!student) return null

  // Permission guard: Only Authorised School Leads can record dropouts (FR-006)
  if (!currentUser.isAuthorisedSchoolLead) {
    return null
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!dropoutDate) {
      setError('Please provide a valid dropout date.')
      return
    }

    if (!reasonCategory) {
      setError('A reason category is mandatory.')
      return
    }

    const result = recordDropout(student.id, {
      dropoutDate,
      reasonCategory,
      verificationStatus,
      notes: notes.trim() || undefined,
    })
    if (!result.success) {
      setError(result.error)
      return
    }

    // Reset and close
    setError(null)
    setNotes('')
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[var(--color-error)]">
              <UserX className="size-5" aria-hidden="true" />
              <DialogTitle>Record Student Dropout</DialogTitle>
            </div>
            <DialogDescription>
              Record an official dropout event for <strong>{student.name}</strong> (Class {student.class}-{student.section}, ID: {student.studentId}).
            </DialogDescription>
          </DialogHeader>

          {/* Warning Banner */}
          <div className="flex items-start gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs text-[var(--color-muted)] leading-relaxed">
            <AlertCircle className="size-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
            <span>
              This changes the student status from Enrolled to Dropped-out. The reason you select is stored as the original record. Later changes by a School Lead are kept as a separate audit history. A reason is never guessed.
            </span>
          </div>

          {error && (
            <p className="text-xs text-[var(--color-error)] font-medium" role="alert">
              {error}
            </p>
          )}

          {/* Dropout Date */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dropout-date"
              className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1"
            >
              <Calendar className="size-3.5" />
              <span>Dropout Effective Date:</span>
            </label>
            <input
              id="dropout-date"
              type="date"
              required
              value={dropoutDate}
              onChange={(e) => setDropoutDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-1 text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            />
          </div>

          {/* Reason Category */}
          <Select
            id="dropout-reason"
            label="Reason Category (Mandatory):"
            value={reasonCategory}
            onChange={(e) => setReasonCategory(e.target.value as DropoutReasonCategory)}
            options={DROPOUT_REASONS}
          />

          {/* Verification Status */}
          <Select
            id="dropout-verification"
            label="Initial Verification Status:"
            value={verificationStatus}
            onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
            options={VERIFICATION_STATUSES}
          />

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dropout-notes"
              className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1"
            >
              <FileText className="size-3.5" />
              <span>Initial Notes / Case Context (Optional):</span>
            </label>
            <textarea
              id="dropout-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Reported by class teacher following 10-day consecutive absence. Home visit scheduled."
              className="w-full rounded-lg border border-[var(--color-border)] bg-white p-2.5 text-xs sm:text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] placeholder:text-[var(--color-muted)] resize-none"
            />
          </div>

          <DialogFooter className="mt-2 flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[var(--color-error)] hover:bg-[var(--color-error)]/90 text-white font-medium"
            >
              Confirm Dropout Record
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Saarthi Record Re-Enrolment Dialog Modal (T026)
// Cites: spec.md FR-050, FR-051, data-model.md ReEnrolmentRecord, Constitution Principle II & VIII

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { Student } from '@/types/student'
import { isValidReEnrolmentDate } from '@/lib/calculations'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertCircle, GraduationCap, Calendar, FileText, CheckCircle2 } from 'lucide-react'

export interface ReEnrolmentDialogProps {
  student: Student | null
  isOpen: boolean
  onClose: () => void
}

const DEFAULT_TODAY_STR = '2024-11-24'

export function ReEnrolmentDialog({ student, isOpen, onClose }: ReEnrolmentDialogProps) {
  const { currentUser, recordReEnrolment } = useSaarthi()

  const [reEnrolmentDate, setReEnrolmentDate] = useState<string>(DEFAULT_TODAY_STR)
  const [notes, setNotes] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  if (!student) return null

  // Permission guard: Only Authorised School Leads can record re-enrolments (FR-006)
  if (!currentUser.isAuthorisedSchoolLead) {
    return null
  }

  // Find latest dropout date for chronological validation
  const latestDropout =
    student.dropouts.length > 0
      ? student.dropouts[student.dropouts.length - 1]
      : null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!reEnrolmentDate) {
      setError('Please provide a valid re-enrolment date.')
      return
    }

    // Chronological validation check (spec FR-051 & edge cases)
    if (latestDropout && !isValidReEnrolmentDate(reEnrolmentDate, latestDropout.dropoutDate)) {
      setError(
        `Invalid chronological date: Re-enrolment date (${reEnrolmentDate}) cannot precede the latest recorded dropout date (${latestDropout.dropoutDate}).`,
      )
      return
    }

    const res = recordReEnrolment(student.id, {
      reEnrolmentDate,
      notes: notes.trim() || undefined,
    })

    if (!res.success) {
      setError(res.error || 'Failed to record re-enrolment.')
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
            <div className="flex items-center gap-2 text-[var(--color-success)]">
              <GraduationCap className="size-5" aria-hidden="true" />
              <DialogTitle>Record Student Re-Enrolment</DialogTitle>
            </div>
            <DialogDescription>
              Formally re-enrol <strong>{student.name}</strong> (Class {student.class}-{student.section}) back into active schooling.
            </DialogDescription>
          </DialogHeader>

          {/* Context Banner */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--color-muted)] font-medium">Most Recent Dropout Date:</span>
              <strong className="text-[var(--color-text)]">
                {latestDropout ? latestDropout.dropoutDate : 'None'}
              </strong>
            </div>
            <p className="text-[11px] text-[var(--color-muted)] leading-tight">
              Prior dropout records and reasons are permanently preserved in the student welfare timeline.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-[var(--color-error)]/10 p-2.5 text-xs text-[var(--color-error)]">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Re-enrolment Date */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reenrolment-date"
              className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1"
            >
              <Calendar className="size-3.5" />
              <span>Re-Enrolment Effective Date:</span>
            </label>
            <input
              id="reenrolment-date"
              type="date"
              required
              value={reEnrolmentDate}
              onChange={(e) => {
                setReEnrolmentDate(e.target.value)
                setError(null)
              }}
              className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-1 text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            />
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reenrolment-notes"
              className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1"
            >
              <FileText className="size-3.5" />
              <span>Rejoining Notes / Resolution (Optional):</span>
            </label>
            <textarea
              id="reenrolment-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Returned after family resolved financial difficulties. Provided learning kit and enrolled in remedial reading support."
              className="w-full rounded-lg border border-[var(--color-border)] bg-white p-2.5 text-xs sm:text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] placeholder:text-[var(--color-muted)] resize-none"
            />
          </div>

          <DialogFooter className="mt-2 flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[var(--color-success)] hover:bg-[var(--color-success)]/90 text-white font-medium flex items-center gap-1.5"
            >
              <CheckCircle2 className="size-4" />
              <span>Confirm Re-Enrolment</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

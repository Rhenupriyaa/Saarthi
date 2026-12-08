// Saarthi Update Dropout Reason & Verification Dialog (T023)
// Cites: spec.md FR-034, data-model.md ReasonAuditEntry, Constitution Principle II & VIII

import { useState, useEffect } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { Student, DropoutRecord, DropoutReasonCategory, VerificationStatus } from '@/types/student'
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
import { Badge } from '@/components/ui/badge'
import { DROPOUT_REASONS, VERIFICATION_STATUSES } from '@/components/students/DropoutDialog'
import { History, FileText, ShieldCheck } from 'lucide-react'

export interface UpdateDropoutReasonDialogProps {
  student: Student | null
  dropoutRecord: DropoutRecord | null
  isOpen: boolean
  onClose: () => void
}

export function UpdateDropoutReasonDialog({
  student,
  dropoutRecord,
  isOpen,
  onClose,
}: UpdateDropoutReasonDialogProps) {
  const { currentUser, updateDropoutReason } = useSaarthi()

  const [newReason, setNewReason] = useState<DropoutReasonCategory>('unknown')
  const [newVerification, setNewVerification] = useState<VerificationStatus>('verified')
  const [changeNotes, setChangeNotes] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  // Reset form when dropoutRecord changes
  useEffect(() => {
    if (dropoutRecord) {
      setNewReason(dropoutRecord.reasonCategory)
      setNewVerification(dropoutRecord.verificationStatus)
      setChangeNotes('')
      setError(null)
    }
  }, [dropoutRecord])

  if (!student || !dropoutRecord) return null

  // Permission guard: Only Authorised School Leads can modify dropout reasons (FR-034)
  if (!currentUser.isAuthorisedSchoolLead) {
    return null
  }

  const previousReasonLabel =
    DROPOUT_REASONS.find((r) => r.value === dropoutRecord.reasonCategory)?.label ||
    dropoutRecord.reasonCategory

  const previousVerificationLabel =
    VERIFICATION_STATUSES.find((v) => v.value === dropoutRecord.verificationStatus)?.label ||
    dropoutRecord.verificationStatus

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!changeNotes.trim()) {
      setError('Please provide change notes explaining the reason for this update (e.g. source of new information).')
      return
    }

    const result = updateDropoutReason(student.id, dropoutRecord.id, {
      reasonCategory: newReason,
      verificationStatus: newVerification,
      notes: changeNotes.trim(),
    })
    if (!result.success) {
      setError(result.error)
      return
    }

    setError(null)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[var(--color-primary)]">
              <History className="size-5" aria-hidden="true" />
              <DialogTitle>Update Dropout Reason & Verification</DialogTitle>
            </div>
            <DialogDescription>
              Record an audited update for <strong>{student.name}</strong> (Class {student.class}-{student.section}). Previous values will be permanently archived in the student audit history.
            </DialogDescription>
          </DialogHeader>

          {/* Previous Values Display */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex flex-col gap-2 text-xs">
            <span className="font-semibold text-[var(--color-muted)] uppercase tracking-wide text-[10px]">
              Current Recorded Values (Archived on update)
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2">
              <div>
                <span className="text-[var(--color-muted)] block text-[11px]">Reason Category:</span>
                <span className="font-semibold text-[var(--color-text)]">{previousReasonLabel}</span>
              </div>
              <div>
                <span className="text-[var(--color-muted)] block text-[11px]">Verification Status:</span>
                <Badge variant="outline" className="text-[10px]">
                  {previousVerificationLabel}
                </Badge>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs text-[var(--color-error)] font-medium" role="alert">
              {error}
            </p>
          )}

          {/* New Reason Category */}
          <Select
            id="update-dropout-reason"
            label="Updated Reason Category:"
            value={newReason}
            onChange={(e) => setNewReason(e.target.value as DropoutReasonCategory)}
            options={DROPOUT_REASONS}
          />

          {/* New Verification Status */}
          <Select
            id="update-dropout-verification"
            label="Updated Verification Status:"
            value={newVerification}
            onChange={(e) => setNewVerification(e.target.value as VerificationStatus)}
            options={VERIFICATION_STATUSES}
          />

          {/* Mandatory Change Notes */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="update-notes"
              className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1"
            >
              <FileText className="size-3.5" />
              <span>Reason for Modification / Audit Notes (Required):</span>
            </label>
            <textarea
              id="update-notes"
              rows={3}
              required
              value={changeNotes}
              onChange={(e) => setChangeNotes(e.target.value)}
              placeholder="e.g. Updated following home visit by Ms. Sunita on 2024-11-22. Confirmed migration to rural district with family."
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
              <ShieldCheck className="size-4" />
              <span>Record Audited Update</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

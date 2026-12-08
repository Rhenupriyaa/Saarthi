// Saarthi Teacher Leave Logging Dialog (T031)
// Cites: spec.md FR-080, FR-081, data-model.md LeaveRecord
// Allows School Leads (or teachers for themselves) to log leave periods.

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { Teacher } from '@/types/teacher'
import { getTodayDateString } from '@/lib/calculations'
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
import { CalendarCheck, AlertCircle } from 'lucide-react'

export interface LeaveDialogProps {
  teacher: Teacher | null
  isOpen: boolean
  onClose: () => void
}

export function LeaveDialog({ teacher, isOpen, onClose }: LeaveDialogProps) {
  const { currentUser, recordLeave } = useSaarthi()

  const [startDate, setStartDate] = useState(() => getTodayDateString())
  const [endDate, setEndDate] = useState(() => getTodayDateString())
  const [leaveType, setLeaveType] = useState<'casual' | 'medical' | 'duty' | 'special'>('casual')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!teacher) return null

  // Volunteers cannot log leave
  if (currentUser.category === 'volunteer') return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!startDate || !endDate) {
      setError('Please provide both start date and end date.')
      return
    }

    if (startDate > endDate) {
      setError('Start date cannot be after end date.')
      return
    }

    const result = recordLeave({
      teacherId: teacher.id,
      startDate,
      endDate,
      leaveType,
      reason: reason.trim() || undefined,
    })

    if (!result.success) {
      setError(result.error)
      return
    }

    // Reset and close
    setError(null)
    setReason('')
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[var(--color-primary)]">
              <CalendarCheck className="size-5" aria-hidden="true" />
              <DialogTitle>Log Teacher Leave</DialogTitle>
            </div>
            <DialogDescription>
              Record an approved leave period for <strong>{teacher.name}</strong> ({teacher.teacherId}).
              This will update on-site staffing availability calculations (FR-081).
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 p-3 text-xs text-[var(--color-error)]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="leave-start-date" className="text-xs font-medium text-[var(--color-text)]">
                Start Date <span className="text-[var(--color-error)]">*</span>
              </label>
              <Input
                id="leave-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="text-xs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="leave-end-date" className="text-xs font-medium text-[var(--color-text)]">
                End Date <span className="text-[var(--color-error)]">*</span>
              </label>
              <Input
                id="leave-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="leave-category" className="text-xs font-medium text-[var(--color-text)]">
              Leave Category <span className="text-[var(--color-error)]">*</span>
            </label>
            <Select
              id="leave-category"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as 'casual' | 'medical' | 'duty' | 'special')}
              className="text-xs"
            >
              <option value="casual">Casual Leave (CL)</option>
              <option value="medical">Medical / Sick Leave</option>
              <option value="duty">Official School Duty</option>
              <option value="special">Special / Emergency Leave</option>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="leave-reason" className="text-xs font-medium text-[var(--color-text)]">
              Notes / Reason (Optional)
            </label>
            <textarea
              id="leave-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Approved medical leave application submitted"
              rows={3}
              className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" className="bg-[var(--color-primary)] text-white">
              Confirm & Save Leave
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

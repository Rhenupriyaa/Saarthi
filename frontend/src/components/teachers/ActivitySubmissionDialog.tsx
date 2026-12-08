// Saarthi External Activity Announcement Submission Dialog (T035)
// Cites: data-model.md ExternalActivity, spec.md FR-090, FR-091, FR-092
// Allows Educational Volunteers and Authorised School Leads to submit external activities.
// Strictly creates status='submitted' with assignedTeacherIds=[] (never auto-assigns teachers).

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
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
import { Briefcase, AlertCircle, Info, ShieldAlert } from 'lucide-react'

export interface ActivitySubmissionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: (title: string) => void
}

export function ActivitySubmissionDialog({
  isOpen,
  onClose,
  onSuccess,
}: ActivitySubmissionDialogProps) {
  const { currentUser, submitExternalActivity } = useSaarthi()

  const canSubmit = currentUser.category === 'volunteer' || currentUser.isAuthorisedSchoolLead

  const [title, setTitle] = useState('')
  const [organisingInstitution, setOrganisingInstitution] = useState('')
  const [purpose, setPurpose] = useState('')
  const [location, setLocation] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [submittedBy, setSubmittedBy] = useState(currentUser.name)
  const [error, setError] = useState<string | null>(null)

  const resetForm = () => {
    setTitle('')
    setOrganisingInstitution('')
    setPurpose('')
    setLocation('')
    setStartDate('')
    setEndDate('')
    setSubmittedBy(currentUser.name)
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!canSubmit) {
      setError('Only Educational Volunteers or Authorised School Leads may submit activity announcements.')
      return
    }

    if (
      !title.trim() ||
      !organisingInstitution.trim() ||
      !purpose.trim() ||
      !location.trim() ||
      !startDate ||
      !endDate ||
      !submittedBy.trim()
    ) {
      setError('Please complete all required activity announcement fields.')
      return
    }

    if (startDate > endDate) {
      setError('Start date cannot be after end date.')
      return
    }

    const result = submitExternalActivity({
      title: title.trim(),
      organisingInstitution: organisingInstitution.trim(),
      purpose: purpose.trim(),
      location: location.trim(),
      startDate,
      endDate,
      submittedBy: submittedBy.trim(),
    })

    if (!result.success) {
      setError(result.error)
      return
    }

    const submittedTitle = title.trim()
    resetForm()
    onSuccess?.(submittedTitle)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        {!canSubmit ? (
          <div className="flex flex-col gap-4">
            <DialogHeader>
              <div className="flex items-center gap-2 text-[var(--color-error)]">
                <ShieldAlert className="size-5" aria-hidden="true" />
                <DialogTitle>Submission Restricted</DialogTitle>
              </div>
              <DialogDescription>
                Only Educational Volunteers or Authorised School Leads may submit external activity announcements (FR-090).
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={handleClose}>
                Close
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <DialogHeader>
              <div className="flex items-center gap-2 text-[var(--color-primary)]">
                <Briefcase className="size-5" aria-hidden="true" />
                <DialogTitle>Submit External Activity Announcement</DialogTitle>
              </div>
              <DialogDescription>
                Propose an educational initiative, workshop, or community session for review by school leadership.
              </DialogDescription>
            </DialogHeader>

            {/* Governance rule callout (FR-091, FR-092) */}
            <div className="flex items-start gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs text-[var(--color-muted)] leading-relaxed">
              <Info className="size-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Submitted announcements appear with status <strong>Submitted</strong>. Zero teachers are assigned automatically; only an Authorised School Lead can confirm faculty assignments.
              </span>
            </div>

            {error && (
              <div
                className="flex items-center gap-2 rounded-lg bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 p-3 text-xs text-[var(--color-error)]"
                role="alert"
              >
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Input
              id="activity-title"
              label="Activity Title *"
              placeholder="e.g. Weekend Reading Circle"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <Input
              id="activity-institution"
              label="Organising Institution / NGO *"
              placeholder="e.g. Padhao India Foundation"
              value={organisingInstitution}
              onChange={(e) => setOrganisingInstitution(e.target.value)}
              required
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="activity-purpose" className="text-sm font-medium text-[var(--color-text)]">
                Purpose & Activity Summary <span className="text-[var(--color-error)]">*</span>
              </label>
              <textarea
                id="activity-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Describe objectives, target grade levels, and support requested from the school..."
                rows={3}
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <Input
              id="activity-location"
              label="Location *"
              placeholder="e.g. Saarthi Govt. Primary School – Activity Hall"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="activity-start-date"
                type="date"
                label="Start Date *"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
              <Input
                id="activity-end-date"
                type="date"
                label="End Date *"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            <Input
              id="activity-submitted-by"
              label="Submitted By *"
              placeholder="Volunteer or Lead name"
              value={submittedBy}
              onChange={(e) => setSubmittedBy(e.target.value)}
              required
            />

            <DialogFooter className="mt-2">
              <Button type="button" variant="outline" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[var(--color-primary)] text-white">
                Submit Announcement
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

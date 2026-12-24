// Saarthi Add Student Dialog Modal
// Connects to POST /api/students via SaarthiContext.createStudent

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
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
import { AlertCircle, UserPlus } from 'lucide-react'

export interface AddStudentDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: (studentName: string) => void
}

export function AddStudentDialog({ isOpen, onClose, onSuccess }: AddStudentDialogProps) {
  const { currentUser, createStudent } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  const [studentCode, setStudentCode] = useState('')
  const [name, setName] = useState('')
  const [className, setClassName] = useState('')
  const [section, setSection] = useState('')
  const [gender, setGender] = useState<'M' | 'F' | 'OTHER'>('M')
  const [dob, setDob] = useState('')
  const [guardianName, setGuardianName] = useState('')
  const [contactNumber, setContactNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isVolunteer) {
    return null
  }

  const resetForm = () => {
    setStudentCode('')
    setName('')
    setClassName('')
    setSection('')
    setGender('M')
    setDob('')
    setGuardianName('')
    setContactNumber('')
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedCode = studentCode.trim()
    const trimmedName = name.trim()
    const trimmedClass = className.trim()
    const trimmedSection = section.trim().toUpperCase()
    const trimmedGuardian = guardianName.trim()
    const trimmedContact = contactNumber.trim()

    if (
      !trimmedCode ||
      trimmedName.length < 2 ||
      !trimmedClass ||
      !trimmedSection ||
      !dob ||
      trimmedGuardian.length < 2 ||
      trimmedContact.length < 3
    ) {
      setError('Please complete all required student fields.')
      return
    }

    if (dob > getTodayDateString()) {
      setError('Date of birth cannot be in the future.')
      return
    }

    if (!isLead && currentUser.assignedClasses.length > 0) {
      const targetClass = `${trimmedClass}-${trimmedSection}`
      if (!currentUser.assignedClasses.includes(targetClass)) {
        setError(
          `Class teachers may only add students to their assigned classes (${currentUser.assignedClasses.join(', ')}).`,
        )
        return
      }
    }

    setSubmitting(true)
    const result = await createStudent({
      studentCode: trimmedCode,
      name: trimmedName,
      className: trimmedClass,
      section: trimmedSection,
      gender,
      dob,
      guardianName: trimmedGuardian,
      contactNumber: trimmedContact,
    })
    setSubmitting(false)

    if (!result.success) {
      setError(result.error)
      return
    }

    resetForm()
    onSuccess?.(trimmedName)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[var(--color-primary)]">
              <UserPlus className="size-5" aria-hidden="true" />
              <DialogTitle>Add Student</DialogTitle>
            </div>
            <DialogDescription>
              {isLead
                ? 'Register a new student in the school directory.'
                : `Register a new student in your assigned classes (${currentUser.assignedClasses.join(', ') || 'None'}).`}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[var(--color-error)]/30 bg-[#F9E8E7] p-3 text-xs text-[#8E2A25]"
            >
              <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="add-student-code"
              label="Student ID *"
              placeholder="e.g. STU-2026-001"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              required
            />
            <Input
              id="add-student-name"
              label="Full Name *"
              placeholder="e.g. Rohan Verma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              id="add-student-class"
              label="Class *"
              placeholder="e.g. 8"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              required
            />
            <Input
              id="add-student-section"
              label="Section *"
              placeholder="e.g. A"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              required
            />
            <Select
              id="add-student-gender"
              label="Gender *"
              value={gender}
              onChange={(e) => setGender(e.target.value as 'M' | 'F' | 'OTHER')}
              options={[
                { value: 'M', label: 'Male' },
                { value: 'F', label: 'Female' },
                { value: 'OTHER', label: 'Other' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="add-student-dob"
              type="date"
              label="Date of Birth *"
              max={getTodayDateString()}
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              required
            />
            <Input
              id="add-student-contact"
              label="Contact Number *"
              placeholder="e.g. 9876500099"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              required
            />
          </div>

          <Input
            id="add-student-guardian"
            label="Guardian Name *"
            placeholder="e.g. Suresh Verma"
            value={guardianName}
            onChange={(e) => setGuardianName(e.target.value)}
            required
          />

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add Student'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

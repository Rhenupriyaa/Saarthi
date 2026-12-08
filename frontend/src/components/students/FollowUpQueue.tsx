// Saarthi Follow-Up Queue List Component (T025)
// Cites: spec.md FR-040, FR-042, FR-043, SC-007, Constitution Principle II, VII, VIII

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { AccessDenied } from '@/components/common/AccessDenied'
import { FollowUpDialog } from '@/components/students/FollowUpDialog'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import type { Student, FollowUpRecord, FollowUpOutcome } from '@/types/student'
import { FOLLOW_UP_OUTCOMES } from '@/components/students/FollowUpDialog'
import {
  PhoneCall,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
} from 'lucide-react'
import { cn } from 'cn'

export interface FollowUpQueueProps {
  onSelectStudent?: (studentId: string) => void
  className?: string
}

interface FlattenedFollowUp {
  student: Student
  followUp: FollowUpRecord
}

export function FollowUpQueue({ onSelectStudent, className }: FollowUpQueueProps) {
  const { currentUser, students } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Filter criteria state
  const [outcomeFilter, setOutcomeFilter] = useState<string>('pending')
  const [searchQuery, setSearchQuery] = useState('')

  // New follow-up dialog state
  const [selectedStudentForFollowUp, setSelectedStudentForFollowUp] = useState<Student | null>(null)
  const [isFollowUpDialogOpen, setIsFollowUpDialogOpen] = useState(false)

  // Determine authorized students
  const accessibleStudents = useMemo(() => {
    if (isVolunteer) return []
    if (!isLead && currentUser.assignedClasses.length > 0) {
      return students.filter((s) =>
        currentUser.assignedClasses.includes(`${s.class}-${s.section}`),
      )
    }
    return students
  }, [isVolunteer, isLead, currentUser.assignedClasses, students])

  // Flatten all follow-ups with student context
  const allFollowUps = useMemo(() => {
    const list: FlattenedFollowUp[] = []
    for (const student of accessibleStudents) {
      for (const fu of student.followUps) {
        list.push({ student, followUp: fu })
      }
    }
    // Sort descending by date
    return list.sort((a, b) => b.followUp.date.localeCompare(a.followUp.date))
  }, [accessibleStudents])

  // Filtered queue
  const filteredQueue = useMemo(() => {
    return allFollowUps.filter(({ student, followUp }) => {
      // Outcome filter
      if (outcomeFilter !== 'all') {
        if (followUp.outcome !== outcomeFilter) return false
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase()
        const matchesName = student.name.toLowerCase().includes(query)
        const matchesStaff = followUp.responsibleStaff.toLowerCase().includes(query)
        const matchesAction = followUp.actionTaken.toLowerCase().includes(query)
        if (!matchesName && !matchesStaff && !matchesAction) return false
      }

      return true
    })
  }, [allFollowUps, outcomeFilter, searchQuery])

  // Helper for outcome badges
  const renderOutcomeBadge = (outcome: FollowUpOutcome) => {
    switch (outcome) {
      case 'pending':
        return (
          <Badge variant="warning" className="flex items-center gap-1">
            <Clock className="size-3" />
            <span>Pending</span>
          </Badge>
        )
      case 'contacted-rejoining':
        return (
          <Badge variant="success" className="flex items-center gap-1">
            <CheckCircle2 className="size-3" />
            <span>Rejoining</span>
          </Badge>
        )
      case 'contacted-resistant':
        return (
          <Badge variant="risk" className="flex items-center gap-1">
            <AlertTriangle className="size-3" />
            <span>Resistant</span>
          </Badge>
        )
      case 'unreachable':
        return <Badge variant="muted">Unreachable</Badge>
      case 'resolved':
        return <Badge variant="default">Resolved</Badge>
      default:
        return <Badge variant="muted">{outcome}</Badge>
    }
  }

  // ─── Volunteer Privacy Gate (Principle VIII & SC-007) ───
  if (isVolunteer) {
    return (
      <AccessDenied
        title="Follow-up Records Restricted"
        message="Educational Volunteers have access to aggregate school statistics only. Individual student follow-up records are confidential to school staff."
      />
    )
  }

  return (
    <div className={cn('flex flex-col gap-5', className)}>
      {/* ─── Top Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-primary)] flex items-center gap-2">
            <PhoneCall className="size-6 text-[var(--color-primary)]" />
            <span>Student Follow-up Records Queue</span>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-muted)]">
            Track student welfare interventions, family counseling, and rejoining progress.
          </p>
        </div>

        <Badge variant="outline" className="text-xs px-2.5 py-1">
          <span>{filteredQueue.length} records shown</span>
        </Badge>
      </div>

      {/* ─── Filters & Search ─── */}
      <Card className="p-4 border-[var(--color-border)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
          {/* Search */}
          <div className="relative">
            <Input
              id="followup-search"
              label="Search Follow-ups:"
              placeholder="Search by student, staff, or action..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
            <Search className="size-4 text-[var(--color-muted)] absolute left-3 top-8 pointer-events-none" />
          </div>

          {/* Outcome Filter */}
          <Select
            id="followup-outcome-filter"
            label="Outcome Status:"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Outcomes' },
              ...FOLLOW_UP_OUTCOMES,
            ]}
          />

          {/* Pending Summary Pill */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
            <Clock className="size-4 text-[var(--color-accent)] shrink-0" />
            <div className="flex flex-col text-xs">
              <span className="font-semibold text-[var(--color-text)]">
                {allFollowUps.filter((f) => f.followUp.outcome === 'pending').length} Pending Actions
              </span>
              <span className="text-[11px] text-[var(--color-muted)]">Requiring staff contact or follow-up</span>
            </div>
          </div>
        </div>
      </Card>

      {/* ─── Follow-up Queue Table ─── */}
      <Card className="p-0 overflow-hidden border-[var(--color-border)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
              <tr>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Student Name
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Class
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Date
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Responsible Staff
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Action Taken
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Outcome
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)] text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[var(--color-muted)]">
                    No follow-up records found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredQueue.map(({ student, followUp }) => (
                  <tr key={followUp.id} className="transition-colors hover:bg-[var(--color-bg)]">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-[var(--color-text)]">
                          {student.name}
                        </span>
                        <span className="text-[11px] text-[var(--color-muted)] font-mono">
                          {student.studentId}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[var(--color-text)]">
                      Class {student.class}-{student.section}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[var(--color-muted)]">
                      {followUp.date}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-medium text-[var(--color-text)]">
                      {followUp.responsibleStaff}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[var(--color-text)] max-w-xs" title={followUp.actionTaken}>
                      <span className="block truncate">{followUp.actionTaken}</span>
                      <span className="block text-[11px] text-[var(--color-muted)] mt-0.5">
                        {followUp.promptedBy === 'irregular-attendance'
                          ? 'Irregular attendance alert'
                          : followUp.dropoutRecordId
                            ? `Dropout ${student.dropouts.find((dropout) => dropout.id === followUp.dropoutRecordId)?.dropoutDate ?? ''}`.trim()
                            : 'No prompt recorded'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {renderOutcomeBadge(followUp.outcome)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedStudentForFollowUp(student)
                            setIsFollowUpDialogOpen(true)
                          }}
                          className="text-xs h-7 px-2"
                          title="Record additional follow-up for this student"
                        >
                          <Plus className="size-3 mr-1" />
                          <span>Follow-up</span>
                        </Button>

                        {onSelectStudent && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onSelectStudent(student.id)}
                            className="text-xs h-7 px-2"
                          >
                            Profile
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Record Follow-up Dialog */}
      <FollowUpDialog
        student={selectedStudentForFollowUp}
        isOpen={isFollowUpDialogOpen}
        onClose={() => {
          setIsFollowUpDialogOpen(false)
          setSelectedStudentForFollowUp(null)
        }}
      />
    </div>
  )
}

// Saarthi Student Directory & Search Component (T019)
// Cites: spec.md FR-010, FR-011, SC-007, Constitution Principle II, VII, VIII

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { AccessDenied } from '@/components/common/AccessDenied'
import { IrregularAttendanceBadge } from '@/components/students/IrregularAttendanceBadge'
import { DropoutDialog } from '@/components/students/DropoutDialog'
import { AddStudentDialog } from '@/components/students/AddStudentDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import type { Student, StudentEnrolmentStatus } from '@/types/student'
import { calculateStudentAbsenceAlert } from '@/lib/calculations'
import {
  Search,
  Users,
  UserX,
  UserPlus,
  AlertTriangle,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react'
import { cn } from 'cn'

export interface StudentListProps {
  onSelectStudent?: (studentId: string) => void
  className?: string
}

export function StudentList({ onSelectStudent, className }: StudentListProps) {
  const { currentUser, students, studentAttendance, settings } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Filter criteria state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedClassFilter, setSelectedClassFilter] = useState('all')
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all')
  const [onlyAlertsFilter, setOnlyAlertsFilter] = useState(false)

  // Dropout dialog state for School Leads
  const [dropoutStudent, setDropoutStudent] = useState<Student | null>(null)
  const [isDropoutDialogOpen, setIsDropoutDialogOpen] = useState(false)
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Determine authorized classes list
  const availableClasses = useMemo(() => {
    if (isVolunteer) return []
    const allClasses = Array.from(
      new Set(students.map((s) => `${s.class}-${s.section}`)),
    ).sort()

    if (!isLead && currentUser.assignedClasses.length > 0) {
      return allClasses.filter((c) => currentUser.assignedClasses.includes(c))
    }
    return allClasses
  }, [isVolunteer, isLead, currentUser.assignedClasses, students])

  // Filter students by role permissions first, then search & filter criteria
  const filteredStudents = useMemo(() => {
    if (isVolunteer) return []

    // 1. Role boundary: restrict regular teachers to their assigned classes
    let baseList = students
    if (!isLead && currentUser.assignedClasses.length > 0) {
      baseList = baseList.filter((s) =>
        currentUser.assignedClasses.includes(`${s.class}-${s.section}`),
      )
    }

    const allEntries = Object.values(studentAttendance).flat()

    // 2. User filters
    return baseList.filter((student) => {
      // Search query (name or studentId)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase()
        const matchesName = student.name.toLowerCase().includes(query)
        const matchesId = student.studentId.toLowerCase().includes(query)
        if (!matchesName && !matchesId) return false
      }

      // Class filter
      if (selectedClassFilter !== 'all') {
        if (`${student.class}-${student.section}` !== selectedClassFilter) {
          return false
        }
      }

      // Status filter
      if (selectedStatusFilter !== 'all') {
        if (student.enrolmentStatus !== selectedStatusFilter) {
          return false
        }
      }

      // Only alerts filter
      if (onlyAlertsFilter) {
        const alert = calculateStudentAbsenceAlert(student.id, allEntries, settings)
        if (!alert.hasAlert) return false
      }

      return true
    })
  }, [
    isVolunteer,
    students,
    isLead,
    currentUser.assignedClasses,
    studentAttendance,
    settings,
    searchQuery,
    selectedClassFilter,
    selectedStatusFilter,
    onlyAlertsFilter,
  ])

  // Status badge helper
  const renderEnrolmentBadge = (status: StudentEnrolmentStatus) => {
    switch (status) {
      case 'enrolled':
        return <Badge variant="success">Enrolled</Badge>
      case 'dropped-out':
        return <Badge variant="risk">Dropped Out</Badge>
      case 'graduated':
        return <Badge variant="info">Graduated</Badge>
      default:
        return <Badge variant="muted">{status}</Badge>
    }
  }

  // ─── Volunteer Privacy Gate (Principle VIII & SC-007) ───
  if (isVolunteer) {
    return (
      <AccessDenied
        title="Student Directory Restricted"
        message="Educational Volunteers have access to aggregate school statistics only. Individual student records and directory searches are confidential to school staff."
      />
    )
  }

  return (
    <div className={cn('flex flex-col gap-5', className)}>
      {/* ─── Page Title & Stats Banner ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-primary)] flex items-center gap-2">
            <GraduationCap className="size-6 text-[var(--color-primary)]" />
            <span>Student Directory</span>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-muted)]">
            {isLead
              ? 'Complete student records across all school classes.'
              : `Showing student records for your assigned classes: ${currentUser.assignedClasses.join(', ') || 'None'}.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs px-2.5 py-1">
            <Users className="size-3.5 mr-1" />
            <span>{filteredStudents.length} Students Listed</span>
          </Badge>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setSuccessMessage(null)
              setIsAddStudentOpen(true)
            }}
            className="text-xs"
          >
            <UserPlus className="size-4" aria-hidden="true" />
            <span>Add Student</span>
          </Button>
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[var(--color-success)]/30 bg-[#EEF2E9] p-3 text-xs text-[#3F4E2D]"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* ─── Search and Filters Bar ─── */}
      <Card className="p-4 border-[var(--color-border)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          {/* Search Input */}
          <div className="relative">
            <Input
              id="student-search-input"
              label="Search Student:"
              placeholder="Search by name or ID (e.g. STU-...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
            <Search className="size-4 text-[var(--color-muted)] absolute left-3 top-8 pointer-events-none" />
          </div>

          {/* Class Filter */}
          <Select
            id="student-class-filter"
            label="Class & Section:"
            value={selectedClassFilter}
            onChange={(e) => setSelectedClassFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Authorised Classes' },
              ...availableClasses.map((cls) => ({
                value: cls,
                label: `Class ${cls}`,
              })),
            ]}
          />

          {/* Enrolment Status Filter */}
          <Select
            id="student-status-filter"
            label="Enrolment Status:"
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Enrolment Statuses' },
              { value: 'enrolled', label: 'Enrolled Only' },
              { value: 'dropped-out', label: 'Dropped Out Only' },
              { value: 'graduated', label: 'Graduated Only' },
            ]}
          />

          {/* Irregular Alert Filter Toggle */}
          <div className="flex items-center h-9">
            <button
              type="button"
              onClick={() => setOnlyAlertsFilter((prev) => !prev)}
              className={cn(
                'w-full h-9 rounded-lg border px-3 text-xs font-semibold flex items-center justify-center gap-2 transition-colors',
                onlyAlertsFilter
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)] shadow-2xs'
                  : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-text)]',
              )}
            >
              <AlertTriangle className="size-4" />
              <span>{onlyAlertsFilter ? 'Showing Alerts Only' : 'Filter by Alerts'}</span>
            </button>
          </div>
        </div>
      </Card>

      {/* ─── Student Directory Table ─── */}
      <Card className="p-0 overflow-hidden border-[var(--color-border)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
              <tr>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Student Name
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)] hidden sm:table-cell">
                  Roll / ID
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Class
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Status
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)]">
                  Attendance Alerts
                </th>
                <th scope="col" className="py-3 px-4 text-xs font-semibold uppercase text-[var(--color-muted)] text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-[var(--color-muted)]">
                    No students match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-[var(--color-bg)]"
                    >
                      {/* Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-[var(--color-text)]">
                            {student.name}
                          </span>
                          <span className="text-[11px] text-[var(--color-muted)] sm:hidden font-mono">
                            {student.studentId}
                          </span>
                        </div>
                      </td>

                      {/* ID */}
                      <td className="py-3.5 px-4 text-xs text-[var(--color-muted)] hidden sm:table-cell font-mono">
                        {student.studentId}
                      </td>

                      {/* Class */}
                      <td className="py-3.5 px-4 text-xs font-medium text-[var(--color-text)]">
                        Class {student.class}-{student.section}
                      </td>

                      {/* Enrolment Status */}
                      <td className="py-3.5 px-4">
                        {renderEnrolmentBadge(student.enrolmentStatus)}
                      </td>

                      {/* Irregular Alert Badge */}
                      <td className="py-3.5 px-4">
                        <IrregularAttendanceBadge studentId={student.id} showCounts />
                      </td>

                      {/* Action CTAs */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Record Dropout (Lead Only) */}
                          {isLead && student.enrolmentStatus === 'enrolled' && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDropoutStudent(student)
                                setIsDropoutDialogOpen(true)
                              }}
                              className="text-[var(--color-error)] border-[var(--color-error)]/30 hover:bg-[var(--color-error)]/10 text-xs h-7 px-2"
                              title="Record Dropout Event (School Lead Action)"
                            >
                              <UserX className="size-3.5 mr-1" />
                              <span>Record Dropout</span>
                            </Button>
                          )}

                          {onSelectStudent && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => onSelectStudent(student.id)}
                              className="text-xs h-7 px-2"
                            >
                              View
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ─── Record Dropout Modal (School Lead Only) ─── */}
      <DropoutDialog
        student={dropoutStudent}
        isOpen={isDropoutDialogOpen}
        onClose={() => {
          setIsDropoutDialogOpen(false)
          setDropoutStudent(null)
        }}
      />

      {/* ─── Add Student Dialog ─── */}
      <AddStudentDialog
        isOpen={isAddStudentOpen}
        onClose={() => setIsAddStudentOpen(false)}
        onSuccess={(studentName) =>
          setSuccessMessage(`Student "${studentName}" added to the directory.`)
        }
      />
    </div>
  )
}

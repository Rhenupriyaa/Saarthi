// Saarthi Teacher Directory Component (T029)
// Cites: spec.md FR-060, FR-061, FR-003, FR-004, FR-120
// Displays teacher staff list, subjects, contact, and calculated on-site availability badge.

import { useState, useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import type { Teacher } from '@/types/teacher'
import { calculateTeacherAvailability, getTodayDateString, resolveTeacherForUser } from '@/lib/calculations'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Search, Mail, Phone, Calendar } from 'lucide-react'
import { LeaveDialog } from '@/components/teachers/LeaveDialog'

interface TeacherListProps {
  onSelectTeacher?: (teacherId: string) => void
  onOpenAttendance?: () => void
}

type BadgeVariantType = 'default' | 'info' | 'muted' | 'outline' | 'risk' | 'success' | 'warning'

export function TeacherList({ onSelectTeacher, onOpenAttendance }: TeacherListProps) {
  const { teachers, teacherAttendance, leaves, activities, assignments, settings, currentUser } = useSaarthi()
  const todayStr = getTodayDateString()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubject, setSelectedSubject] = useState<string>('all')
  const [selectedAvailability, setSelectedAvailability] = useState<string>('all')
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)
  const [selectedTeacherForLeave, setSelectedTeacherForLeave] = useState<Teacher | null>(null)

  const isLead = currentUser.isAuthorisedSchoolLead
  const isVolunteer = currentUser.category === 'volunteer'
  const ownTeacher = useMemo(
    () => resolveTeacherForUser(currentUser, teachers),
    [currentUser, teachers],
  )

  // Map of activity dates
  const activityDatesMap = useMemo(() => {
    const map = new Map<string, { startDate: string; endDate: string }>()
    for (const act of activities) {
      map.set(act.id, { startDate: act.startDate, endDate: act.endDate })
    }
    return map
  }, [activities])

  // Current day teacher attendance entries
  const currentAttendanceEntries = useMemo(() => {
    return teacherAttendance[todayStr] || []
  }, [teacherAttendance, todayStr])

  // Get availability status per teacher
  const teacherAvailabilityMap = useMemo(() => {
    const map = new Map<string, { status: 'present' | 'duty' | 'leave' | 'absent'; label: string; badgeVariant: BadgeVariantType }>()

    for (const teacher of teachers) {
      // 1. Check if confirmed on external duty
      const onDutyAssignment = assignments.find((a) => {
        if (a.teacherId !== teacher.id) return false
        const dates = activityDatesMap.get(a.activityId)
        if (!dates) return false
        return todayStr >= dates.startDate && todayStr <= dates.endDate
      })

      // 2. Check if on leave
      const onLeaveRecord = leaves.find((l) => {
        return l.teacherId === teacher.id && todayStr >= l.startDate && todayStr <= l.endDate
      })

      // 3. Check recorded daily attendance status
      const attEntry = currentAttendanceEntries.find((e) => e.teacherId === teacher.id)

      if (onDutyAssignment || attEntry?.status === 'external-duty') {
        map.set(teacher.id, {
          status: 'duty',
          label: 'External Duty',
          badgeVariant: 'info',
        })
      } else if (onLeaveRecord || attEntry?.status === 'on-leave') {
        map.set(teacher.id, {
          status: 'leave',
          label: 'On Leave',
          badgeVariant: 'warning',
        })
      } else if (attEntry?.status === 'absent') {
        map.set(teacher.id, {
          status: 'absent',
          label: 'Absent',
          badgeVariant: 'risk',
        })
      } else {
        map.set(teacher.id, {
          status: 'present',
          label: 'On-site Present',
          badgeVariant: 'success',
        })
      }
    }
    return map
  }, [todayStr, teachers, assignments, leaves, currentAttendanceEntries, activityDatesMap])

  // Unique subjects for filter
  const allSubjects = useMemo(() => {
    const subjectsSet = new Set<string>()
    teachers.forEach((t) => t.subjects.forEach((s) => subjectsSet.add(s)))
    return Array.from(subjectsSet).sort()
  }, [teachers])

  // Filtered teachers list
  const filteredTeachers = useMemo(() => {
    return teachers.filter((teacher) => {
      // Search
      const matchesSearch =
        teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        teacher.teacherId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        teacher.subjects.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()))

      if (!matchesSearch) return false

      // Subject
      if (selectedSubject !== 'all' && !teacher.subjects.includes(selectedSubject)) {
        return false
      }

      // Availability status
      if (selectedAvailability !== 'all') {
        const status = teacherAvailabilityMap.get(teacher.id)?.status
        if (status !== selectedAvailability) return false
      }

      return true
    })
  }, [teachers, searchQuery, selectedSubject, selectedAvailability, teacherAvailabilityMap])

  // Summary counts for today
  const availabilitySummary = useMemo(() => {
    return calculateTeacherAvailability(
      todayStr,
      teachers.length,
      currentAttendanceEntries,
      leaves,
      assignments,
      activityDatesMap,
      settings,
    )
  }, [todayStr, teachers.length, currentAttendanceEntries, leaves, assignments, activityDatesMap, settings])

  const handleOpenLeaveModal = (teacher: Teacher) => {
    setSelectedTeacherForLeave(teacher)
    setIsLeaveDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)] tracking-tight">Teacher Directory</h1>
          <p className="text-sm text-[var(--color-muted)]">
            School instructional staff, assigned subjects, and on-site availability tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isVolunteer && ownTeacher && onSelectTeacher && (
            <Button
              variant="default"
              size="sm"
              onClick={() => onSelectTeacher(ownTeacher.id)}
              className="bg-[var(--color-primary)] text-white text-xs"
            >
              My Attendance & Duties
            </Button>
          )}
          {!isVolunteer && onOpenAttendance && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenAttendance}
              className="flex items-center gap-2"
            >
              <Calendar className="size-4" />
              <span>Daily Attendance Grid</span>
            </Button>
          )}
        </div>
      </div>

      {/* Staffing Quick Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4 border-l-4 border-l-[var(--color-primary)]">
          <div className="text-xs font-medium text-[var(--color-muted)]">Total Staff</div>
          <div className="text-2xl font-bold text-[var(--color-text)] mt-1">{teachers.length}</div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">Faculty members</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-[var(--color-success)]">
          <div className="text-xs font-medium text-[var(--color-muted)]">Present On-site</div>
          <div className="text-2xl font-bold text-[var(--color-success)] mt-1">{availabilitySummary.presentOnSite}</div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">Threshold: {settings.minimumStaffingHeadcount}</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-[var(--color-secondary)]">
          <div className="text-xs font-medium text-[var(--color-muted)]">External Duty</div>
          <div className="text-2xl font-bold text-[var(--color-text)] mt-1">{availabilitySummary.onExternalDuty}</div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">NGO & Dept programs</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-[var(--color-accent)]">
          <div className="text-xs font-medium text-[var(--color-muted)]">On Leave / Absent</div>
          <div className="text-2xl font-bold text-[var(--color-text)] mt-1">{availabilitySummary.onLeave + availabilitySummary.absent}</div>
          <div className="text-xs text-[var(--color-muted)] mt-0.5">{availabilitySummary.onLeave} leave, {availabilitySummary.absent} absent</div>
        </Card>
      </div>

      {/* Directory Table Card */}
      <Card>
        <CardHeader className="pb-3 border-b border-[var(--color-border)]">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-base font-semibold text-[var(--color-text)]">
                Teaching Faculty Roster
              </CardTitle>
              <CardDescription>
                Showing {filteredTeachers.length} of {teachers.length} teachers
              </CardDescription>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="relative w-full sm:w-60">
                <Search className="absolute left-2.5 top-2.5 size-4 text-[var(--color-muted)]" aria-hidden="true" />
                <Input
                  aria-label="Search teachers by name, ID, or subject"
                  placeholder="Search name or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 text-xs h-9"
                />
              </div>

              <div className="w-full sm:w-36">
                <Select
                  aria-label="Filter teachers by subject"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="text-xs h-9"
                >
                  <option value="all">All Subjects</option>
                  {allSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="w-full sm:w-36">
                <Select
                  aria-label="Filter teachers by availability status"
                  value={selectedAvailability}
                  onChange={(e) => setSelectedAvailability(e.target.value)}
                  className="text-xs h-9"
                >
                  <option value="all">All Statuses</option>
                  <option value="present">On-site Present</option>
                  <option value="duty">External Duty</option>
                  <option value="leave">On Leave</option>
                  <option value="absent">Absent</option>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[var(--color-surface)]">
                <TableHead className="w-24">ID</TableHead>
                <TableHead>Teacher Name</TableHead>
                <TableHead>Subjects</TableHead>
                <TableHead>Assigned Classes</TableHead>
                <TableHead>Availability (Today)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTeachers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-sm text-[var(--color-muted)]">
                    No teachers found matching your filters.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTeachers.map((teacher) => {
                  const avail = teacherAvailabilityMap.get(teacher.id) || {
                    status: 'present',
                    label: 'On-site Present',
                    badgeVariant: 'default' as const,
                  }

                  return (
                    <TableRow key={teacher.id} className="hover:bg-[var(--color-surface)]/50">
                      <TableCell className="font-mono text-xs font-semibold text-[var(--color-muted)]">
                        {teacher.teacherId}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[var(--color-text)]">{teacher.name}</span>
                          {teacher.isSchoolLead && (
                            <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-[var(--color-primary)] text-[var(--color-primary)]">
                              Lead
                            </Badge>
                          )}
                        </div>
                        {!isVolunteer && (
                          <div className="flex items-center gap-3 text-xs text-[var(--color-muted)] mt-0.5">
                            <span className="flex items-center gap-1">
                              <Mail className="size-3" />
                              {teacher.email}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="size-3" />
                              {teacher.contactNumber}
                            </span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {teacher.subjects.map((subj) => (
                            <Badge key={subj} variant="muted" className="text-[10px] py-0">
                              {subj}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 text-xs text-[var(--color-muted)]">
                          {teacher.assignedClasses.join(', ')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={avail.badgeVariant} className="text-xs">
                          {avail.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Log leave action for School Leads or self (FR-080) */}
                          {(!isVolunteer && (isLead || ownTeacher?.id === teacher.id)) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs text-[var(--color-primary)]"
                              onClick={() => handleOpenLeaveModal(teacher)}
                            >
                              Log Leave
                            </Button>
                          )}
                          {/* View personal attendance/duties strictly limited to School Lead or self (FR-003) */}
                          {onSelectTeacher && !isVolunteer && (isLead || ownTeacher?.id === teacher.id) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => onSelectTeacher(teacher.id)}
                            >
                              {ownTeacher?.id === teacher.id ? 'My Record' : 'View'}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Leave Logging Dialog */}
      <LeaveDialog
        teacher={selectedTeacherForLeave}
        isOpen={isLeaveDialogOpen}
        onClose={() => {
          setIsLeaveDialogOpen(false)
          setSelectedTeacherForLeave(null)
        }}
      />
    </div>
  )
}

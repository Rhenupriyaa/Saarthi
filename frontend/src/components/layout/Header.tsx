// Saarthi Application Header with User Profile Selector (T012)
// Adheres to Saarthi Design System, Constitution Principle II, and privacy boundaries

import { useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { MOCK_USERS } from '@/context/SaarthiContext'
import { calculateStudentAbsenceAlert } from '@/lib/calculations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Menu,
  GraduationCap,
  Bell,
  ShieldCheck,
  User,
  HeartHandshake,
} from 'lucide-react'
import { cn } from 'cn'

export interface HeaderProps {
  onToggleSidebar?: () => void
  isSidebarOpen?: boolean
  className?: string
}

export function Header({ onToggleSidebar, isSidebarOpen, className }: HeaderProps) {
  const {
    currentUser,
    switchUserContext,
    settings,
    students,
    studentAttendance,
  } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'

  // Calculate active student absence alerts, respecting role permissions
  // Volunteers must NEVER receive or see individual student alert counts (Principle VIII)
  const attendanceAlertCount = useMemo(() => {
    if (isVolunteer) return 0

    const allEntries = Object.values(studentAttendance).flat()
    return students.reduce((count, student) => {
      // Filter by assigned classes for non-lead teachers
      if (!currentUser.isAuthorisedSchoolLead && currentUser.assignedClasses.length > 0) {
        const classCode = `${student.class}-${student.section}`
        if (!currentUser.assignedClasses.includes(classCode)) {
          return count
        }
      }

      const alert = calculateStudentAbsenceAlert(student.id, allEntries, settings)
      return alert.hasAlert ? count + 1 : count
    }, 0)
  }, [isVolunteer, currentUser, students, studentAttendance, settings])

  const handleUserChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    switchUserContext(event.target.value)
  }

  const formatUserLabel = (user: (typeof MOCK_USERS)[number]) => {
    if (user.category === 'volunteer') {
      return `${user.name} — Educational Volunteer`
    }
    if (user.isAuthorisedSchoolLead) {
      return `${user.name} — Teacher (Authorised School Lead)`
    }
    const classInfo = user.assignedClasses.length > 0 ? ` (${user.assignedClasses.join(', ')})` : ''
    return `${user.name} — Class Teacher${classInfo}`
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[var(--color-border)] bg-white px-4 md:px-6 shadow-xs',
        className,
      )}
    >
      {/* ─── Left: Mobile & Tablet Menu + Platform Branding ─── */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleSidebar && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? 'Close navigation sidebar' : 'Open navigation sidebar'}
            aria-expanded={isSidebarOpen}
            className="lg:hidden shrink-0 text-[var(--color-text)] hover:bg-[var(--color-primary-light)]"
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        )}

        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white shadow-xs">
            <GraduationCap className="size-4 sm:size-5" aria-hidden="true" />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm sm:text-base font-bold tracking-tight text-[var(--color-primary)]">
                Saarthi
              </span>
              <span className="hidden md:inline-block text-xs font-medium text-[var(--color-muted)]">
                • School Support & Coordination
              </span>
            </div>
            <span
              className="text-[11px] sm:text-xs text-[var(--color-text)] truncate max-w-[105px] sm:max-w-[260px] lg:max-w-md font-medium"
              title={settings.schoolName}
            >
              {settings.schoolName}
            </span>
          </div>
        </div>
      </div>

      {/* ─── Right: Role Status & Profile Selector ─── */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Attendance alert pill (teachers & leads only) */}
        {!isVolunteer && attendanceAlertCount > 0 && (
          <div
            className="hidden sm:flex items-center gap-1.5 rounded-full bg-[var(--color-accent-light)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] border border-[var(--color-accent)]"
            title={`${attendanceAlertCount} student(s) with irregular attendance needing follow-up`}
          >
            <Bell className="size-3.5 text-[var(--color-accent)] fill-current" aria-hidden="true" />
            <span>{attendanceAlertCount} Alerts</span>
          </div>
        )}

        {/* Current Role Badge */}
        <div className="hidden lg:flex items-center">
          {currentUser.category === 'volunteer' ? (
            <Badge
              variant="info"
              className="flex items-center gap-1 font-medium"
            >
              <HeartHandshake className="size-3.5" aria-hidden="true" />
              <span>Volunteer</span>
            </Badge>
          ) : currentUser.isAuthorisedSchoolLead ? (
            <Badge
              variant="default"
              className="flex items-center gap-1 font-semibold bg-[var(--color-primary-dark)] text-white"
            >
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>Teacher • School Lead</span>
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="flex items-center gap-1 font-medium"
            >
              <User className="size-3.5" aria-hidden="true" />
              <span>Class Teacher</span>
            </Badge>
          )}
        </div>

        {/* Profile Switcher Dropdown */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="user-profile-select"
            className="hidden xl:inline-block text-xs font-medium text-[var(--color-muted)] whitespace-nowrap"
          >
            Active Role:
          </label>
          <div className="relative">
            <select
              id="user-profile-select"
              aria-label="Switch active user profile"
              value={currentUser.id}
              onChange={handleUserChange}
              className="h-9 max-w-[130px] sm:max-w-[260px] rounded-lg border border-[var(--color-border)] bg-white px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              {MOCK_USERS.map((user) => (
                <option key={user.id} value={user.id}>
                  {formatUserLabel(user)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  )
}

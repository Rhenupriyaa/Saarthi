// Saarthi Role-Filtered Navigation Sidebar (T013)
// Spec references: FR-130, FR-132, SC-007, Constitution Principle VIII

import { useSaarthi } from '@/context/useSaarthi'
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  UserX,
  PhoneCall,
  Users,
  CalendarCheck,
  Briefcase,
  Calendar,
  BarChart3,
  Settings,
  X,
} from 'lucide-react'
import { cn } from 'cn'

export interface SidebarNavProps {
  currentRoute: string
  onNavigate: (route: string) => void
  onClose?: () => void
  className?: string
}

interface NavItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
  section: 'core' | 'students' | 'teachers' | 'admin'
}

export function SidebarNav({
  currentRoute,
  onNavigate,
  onClose,
  className,
}: SidebarNavProps) {
  const { currentUser } = useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // All possible navigation items
  const allNavItems: NavItem[] = [
    // ─── Core ───
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      section: 'core',
    },

    // ─── Student Welfare (Module 1) — Strictly prohibited for Volunteers (FR-132, SC-007) ───
    {
      id: 'students',
      label: 'Students Directory',
      icon: GraduationCap,
      section: 'students',
    },
    {
      id: 'student-attendance',
      label: 'Student Attendance',
      icon: ClipboardCheck,
      section: 'students',
    },
    {
      id: 'dropouts',
      label: 'Dropout & Re-enrolment',
      icon: UserX,
      section: 'students',
      badge: 'Lead',
    },
    {
      id: 'follow-ups',
      label: 'Follow-up Records',
      icon: PhoneCall,
      section: 'students',
    },

    // ─── Teachers & Coordination (Module 2) ───
    {
      id: 'teachers',
      label: 'Teacher Directory',
      icon: Users,
      section: 'teachers',
    },
    {
      id: 'teacher-attendance',
      label: 'Teacher Attendance',
      icon: CalendarCheck,
      section: 'teachers',
    },
    {
      id: 'external-duties',
      label: 'External Duties',
      icon: Briefcase,
      section: 'teachers',
    },
    {
      id: 'calendar',
      label: 'Activity Calendar',
      icon: Calendar,
      section: 'teachers',
    },

    // ─── Administration & Reports ───
    {
      id: 'reports',
      label: 'Reports & Analytics',
      icon: BarChart3,
      section: 'admin',
    },
    {
      id: 'settings',
      label: 'School Settings',
      icon: Settings,
      section: 'admin',
      badge: 'Lead',
    },
  ]

  // Filter items based on user role permissions (FR-061, FR-132, SC-007)
  const allowedNavItems = allNavItems.filter((item) => {
    // Volunteers see Overview, Teacher Directory (aggregate faculty list per FR-061), External Duties, and Activity Calendar
    if (isVolunteer) {
      return ['overview', 'teachers', 'external-duties', 'calendar'].includes(item.id)
    }

    // School Lead has access to everything
    if (isLead) {
      return true
    }

    // Regular Teachers cannot access Lead-only administrative settings and dropouts
    if (item.id === 'settings' || item.id === 'dropouts') {
      return false
    }

    return true
  })

  // Group items by section
  const sectionTitles: Record<NavItem['section'], string> = {
    core: 'Dashboard',
    students: 'Student Welfare',
    teachers: 'Teachers & External Duties',
    admin: 'Administration',
  }

  const sections: NavItem['section'][] = ['core', 'students', 'teachers', 'admin']

  return (
    <aside
      className={cn(
        'flex h-full w-56 flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)] select-none',
        className,
      )}
    >
      {/* ─── Drawer Header (Close button) ─── */}
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3 bg-[var(--color-surface-elevated)]">
        <span className="text-sm font-semibold text-[var(--color-primary-dark)]">
          Navigation
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            aria-label="Close navigation sidebar"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* ─── Navigation List ─── */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        aria-label="Primary navigation"
      >
        {sections.map((section) => {
          const itemsInSection = allowedNavItems.filter((i) => i.section === section)
          if (itemsInSection.length === 0) return null

          return (
            <div key={section} className="space-y-1">
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                {sectionTitles[section]}
              </p>
              <div className="space-y-0.5 pt-1">
                {itemsInSection.map((item) => {
                  const Icon = item.icon
                  const isActive = currentRoute === item.id

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id)
                        if (onClose) onClose()
                      }}
                      className={cn(
                        'flex w-full items-center justify-between border-l-2 px-2.5 py-1.5 text-xs transition-colors duration-150 text-left',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-r-md',
                        isActive
                          ? 'border-[var(--color-primary)] text-[var(--color-primary-dark)] font-semibold bg-[var(--color-primary-light)]/50'
                          : 'border-transparent text-[var(--color-text)]/80 hover:text-[var(--color-text)] hover:bg-[var(--color-surface)]/70',
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            'size-4 shrink-0',
                            isActive
                              ? 'text-[var(--color-primary)]'
                              : 'text-[var(--color-muted)]',
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badge && (
                        <span className="ml-2 text-[9px] font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* ─── Footer: Privacy Indicator for Volunteers ─── */}
      {isVolunteer && (
        <div className="px-3.5 py-3 border-t border-[var(--color-border)] bg-[var(--color-surface)]/50">
          <p className="text-[11px] leading-relaxed text-[var(--color-muted)]">
            <strong className="text-[var(--color-text)]">Privacy Mode:</strong> Student records and individual PII are protected.
          </p>
        </div>
      )}
    </aside>
  )
}

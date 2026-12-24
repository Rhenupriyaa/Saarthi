// Saarthi Unified Application Shell (T014)
// Cites: spec.md FR-130, FR-132, SC-007, SC-008, SC-009

import { useState, useEffect, type ReactNode } from 'react'
import { Header } from '@/components/layout/Header'
import { SidebarNav } from '@/components/layout/SidebarNav'
import { useSaarthi } from '@/context/useSaarthi'
import { AccessDenied } from '@/components/common/AccessDenied'
import { cn } from 'cn'

export interface AppShellProps {
  currentRoute?: string
  onNavigate?: (route: string) => void
  children?: ReactNode
  className?: string
}

export function AppShell({
  currentRoute = 'overview',
  onNavigate,
  children,
  className,
}: AppShellProps) {
  const { currentUser } = useSaarthi()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [internalRoute, setInternalRoute] = useState(currentRoute)

  const activeRoute = onNavigate ? currentRoute : internalRoute

  const handleNavigate = (route: string) => {
    setInternalRoute(route)
    setIsMobileSidebarOpen(false)
    if (onNavigate) {
      onNavigate(route)
    }
  }

  // Close mobile sidebar on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Volunteer Privacy & Role Security Guard (Principle VIII & SC-007, FR-004, FR-132)
  const isVolunteer = currentUser.category === 'volunteer'
  const isVolunteerRestrictedRoute = [
    'students',
    'student-attendance',
    'student-profile',
    'dropouts',
    'follow-ups',
    'teacher-attendance',
    'teacher-profile',
    'reports',
    'settings',
  ].includes(activeRoute)
  const isLeadOnlyRoute = ['settings', 'dropouts'].includes(activeRoute) && !currentUser.isAuthorisedSchoolLead

  const isRestricted = (isVolunteer && isVolunteerRestrictedRoute) || isLeadOnlyRoute

  return (
    <div className={cn('min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]', className)}>
      {/* ─── Top Header ─── */}
      <Header
        onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        isSidebarOpen={isMobileSidebarOpen}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* ─── Collapsible Left-Side Drawer (All Viewports) ─── */}
        <div
          className={cn(
            'fixed inset-0 z-50 flex transition-opacity duration-150',
            isMobileSidebarOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none',
          )}
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-modal={isMobileSidebarOpen ? 'true' : undefined}
          role={isMobileSidebarOpen ? 'dialog' : undefined}
          aria-label="Navigation menu"
          aria-hidden={!isMobileSidebarOpen}
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/30 lg:bg-black/15 transition-opacity duration-150" />

          {/* Drawer Panel */}
          <div
            className={cn(
              'relative z-10 w-60 max-w-[82vw] bg-[var(--color-bg)] h-full shadow-lg border-r border-[var(--color-border)] flex flex-col transition-transform duration-150 ease-out',
              isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarNav
              currentRoute={activeRoute}
              onNavigate={handleNavigate}
              onClose={() => setIsMobileSidebarOpen(false)}
            />
          </div>
        </div>

        {/* ─── Main Content Area ─── */}
        <main
          className="flex-1 min-w-0 overflow-y-auto px-3 py-5 sm:px-6 sm:py-6 lg:px-8 max-w-7xl mx-auto w-full focus:outline-none"
          tabIndex={-1}
        >
          {isRestricted ? (
            <AccessDenied
              title={isVolunteer ? 'Student Privacy Boundary' : 'Permission Restricted'}
              message={
                isVolunteer
                  ? 'Educational Volunteers have access to aggregate school-level metrics only. Zero individual student names, profiles, IDs, or attendance logs are accessible to protect student privacy.'
                  : 'This section is restricted to Authorised School Leads (Headmasters). Your current teacher account does not have school-wide management elevation.'
              }
              onReturnHome={() => handleNavigate('overview')}
            />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}

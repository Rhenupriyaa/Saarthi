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

      <div className="flex-1 flex overflow-hidden">
        {/* ─── Desktop Persistent Sidebar ─── */}
        <div className="hidden lg:flex shrink-0">
          <SidebarNav
            currentRoute={activeRoute}
            onNavigate={handleNavigate}
          />
        </div>

        {/* ─── Mobile / Tablet Off-Canvas Sidebar Overlay ─── */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden bg-black/40 backdrop-blur-xs transition-opacity duration-200"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-modal="true"
            role="dialog"
            aria-label="Mobile navigation menu"
          >
            <div
              className="relative w-64 max-w-[80vw] bg-white h-full shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside sidebar
            >
              <SidebarNav
                currentRoute={activeRoute}
                onNavigate={handleNavigate}
                onClose={() => setIsMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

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

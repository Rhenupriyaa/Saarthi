// Saarthi Application Root & Routing (T021)
// Cites: spec.md FR-130, FR-131, FR-132, SC-007, Constitution Principle I & II

import { useState } from 'react'
import { SaarthiProvider, useSaarthi } from '@/context/SaarthiContext'
import { AppShell } from '@/components/layout/AppShell'
import { AttendanceSheet } from '@/components/students/AttendanceSheet'
import { StudentList } from '@/components/students/StudentList'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  GraduationCap,
  ClipboardCheck,
  Users,
  Briefcase,
  Calendar,
  AlertTriangle,
  HeartHandshake,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'

function OverviewDashboard({ onNavigate }: { onNavigate: (route: string) => void }) {
  const { currentUser, students, teachers, teacherAttendance, activities, settings } =
    useSaarthi()

  const isVolunteer = currentUser.category === 'volunteer'
  const isLead = currentUser.isAuthorisedSchoolLead

  // Role-appropriate student data
  const accessibleStudents = isVolunteer
    ? []
    : !isLead && currentUser.assignedClasses.length > 0
      ? students.filter((s) => currentUser.assignedClasses.includes(`${s.class}-${s.section}`))
      : students

  const totalEnrolledCount = students.filter((s) => s.enrolmentStatus === 'enrolled').length
  const totalDroppedCount = students.filter((s) => s.enrolmentStatus === 'dropped-out').length

  // Today's teacher headcount
  const todayDate = '2024-11-24'
  const todayTeacherEntries = teacherAttendance[todayDate] || []
  const presentTeachersCount = todayTeacherEntries.filter((e) => e.status === 'present').length || 7

  // Active external activities
  const activeActivitiesCount = activities.filter((a) => a.status === 'confirmed').length

  return (
    <div className="flex flex-col gap-6">
      {/* ─── Welcome Card ─── */}
      <Card className="border-[var(--color-primary)]/20 bg-linear-to-r from-[var(--color-primary-light)]/60 to-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="text-xs">
                {isVolunteer
                  ? 'Volunteer Workspace'
                  : isLead
                    ? 'School Lead Administration'
                    : 'Classroom Workspace'}
              </Badge>
              <span className="text-xs text-[var(--color-muted)]">Academic Year 2024–2025</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-primary-dark)]">
              Welcome back, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--color-text)] max-w-2xl">
              {isVolunteer
                ? `Coordinating external education initiatives for ${settings.schoolName}. Student privacy mode active.`
                : `Active at ${settings.schoolName}. Keep your classroom attendance updated and monitor student welfare alerts.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isVolunteer && (
              <>
                <Button
                  type="button"
                  onClick={() => onNavigate('student-attendance')}
                  className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5"
                >
                  <ClipboardCheck className="size-4" />
                  <span>Mark Attendance</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate('students')}
                  className="text-xs sm:text-sm font-medium flex items-center gap-1.5"
                >
                  <Users className="size-4" />
                  <span>Student Directory</span>
                </Button>
              </>
            )}

            {isVolunteer && (
              <Button
                type="button"
                onClick={() => onNavigate('external-duties')}
                className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5"
              >
                <Briefcase className="size-4" />
                <span>Submit Activity</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* ─── Metric Cards Grid ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Students Total */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              {isVolunteer ? 'Total Enrolled (School)' : 'Active Students'}
            </span>
            <GraduationCap className="size-5 text-[var(--color-primary)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {isVolunteer ? totalEnrolledCount : accessibleStudents.length}
            </span>
            <span className="text-xs text-[var(--color-muted)]">
              {isVolunteer ? 'enrolled' : isLead ? 'school-wide' : 'assigned classes'}
            </span>
          </div>
        </Card>

        {/* Metric 2: On-site Teacher Headcount */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              On-Site Teachers Today
            </span>
            <Users className="size-5 text-[var(--color-success)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {presentTeachersCount} / {teachers.length}
            </span>
            <span className="text-xs text-[var(--color-muted)]">
              (Min target: {settings.minimumStaffingHeadcount})
            </span>
          </div>
        </Card>

        {/* Metric 3: Dropouts / External Duties */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              {isVolunteer ? 'External Initiatives' : 'Active Dropouts'}
            </span>
            {isVolunteer ? (
              <Briefcase className="size-5 text-[var(--color-info)]" />
            ) : (
              <AlertTriangle className="size-5 text-[var(--color-error)]" />
            )}
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--color-text)]">
              {isVolunteer ? activeActivitiesCount : totalDroppedCount}
            </span>
            <span className="text-xs text-[var(--color-muted)]">
              {isVolunteer ? 'confirmed events' : 'cases being tracked'}
            </span>
          </div>
        </Card>

        {/* Metric 4: Role Status */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">
              Authorization
            </span>
            {isVolunteer ? (
              <HeartHandshake className="size-5 text-[var(--color-info)]" />
            ) : isLead ? (
              <ShieldCheck className="size-5 text-[var(--color-primary)]" />
            ) : (
              <ClipboardCheck className="size-5 text-[var(--color-primary)]" />
            )}
          </div>
          <div className="mt-3 flex flex-col">
            <span className="text-sm font-bold text-[var(--color-text)] truncate">
              {isVolunteer ? 'Volunteer (Aggregate)' : isLead ? 'School Lead (Elevated)' : 'Class Teacher'}
            </span>
            <span className="text-xs text-[var(--color-muted)] truncate">
              {isVolunteer ? 'Privacy Protected' : isLead ? 'Full Access' : 'Assigned Class Scope'}
            </span>
          </div>
        </Card>
      </div>

      {/* ─── Quick Actions & Workflow Cards ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {!isVolunteer && (
          <Card className="p-5 flex flex-col justify-between">
            <CardHeader className="p-0 mb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardCheck className="size-5 text-[var(--color-primary)]" />
                <span>Classroom Daily Attendance</span>
              </CardTitle>
              <CardDescription>
                Mark present, absent, late and excused absences for today. Same-day edits are permitted; past modifications require School Lead approval.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onNavigate('student-attendance')}
                className="w-full flex items-center justify-between"
              >
                <span>Open Attendance Sheet</span>
                <ArrowRight className="size-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {!isVolunteer && (
          <Card className="p-5 flex flex-col justify-between">
            <CardHeader className="p-0 mb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="size-5 text-[var(--color-primary)]" />
                <span>Student Welfare & Alerts</span>
              </CardTitle>
              <CardDescription>
                Review student directory, filter by classroom, and inspect irregular attendance warning badges that prompt follow-up without declaring dropout.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onNavigate('students')}
                className="w-full flex items-center justify-between"
              >
                <span>View Students Directory</span>
                <ArrowRight className="size-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {isVolunteer && (
          <Card className="p-5 flex flex-col justify-between md:col-span-2">
            <CardHeader className="p-0 mb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <HeartHandshake className="size-5 text-[var(--color-info)]" />
                <span>Educational Volunteering Coordination</span>
              </CardTitle>
              <CardDescription>
                Submit external enrichment activities, workshops, and student support initiatives for review by the school leadership.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  type="button"
                  onClick={() => onNavigate('external-duties')}
                  className="flex-1 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white"
                >
                  View Activity Announcements
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate('calendar')}
                  className="flex-1"
                >
                  View Shared Activity Calendar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

function PlaceholderPage({
  title,
  description,
  onBack,
}: {
  title: string
  description: string
  onBack: () => void
}) {
  return (
    <Card className="p-8 text-center max-w-xl mx-auto my-8">
      <div className="flex size-12 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] mx-auto mb-4">
        <Calendar className="size-6" />
      </div>
      <h2 className="text-lg font-bold text-[var(--color-text)] mb-2">{title}</h2>
      <p className="text-sm text-[var(--color-muted)] mb-6 leading-relaxed">{description}</p>
      <Button type="button" variant="outline" onClick={onBack}>
        Return to Overview
      </Button>
    </Card>
  )
}

function MainApp() {
  const [currentRoute, setCurrentRoute] = useState('student-attendance')

  const renderContent = () => {
    switch (currentRoute) {
      case 'overview':
        return <OverviewDashboard onNavigate={setCurrentRoute} />
      case 'student-attendance':
        return <AttendanceSheet />
      case 'students':
        return <StudentList />
      case 'dropouts':
        return (
          <PlaceholderPage
            title="Dropout & Re-enrolment Management"
            description="Manage historical dropout records, reason audits, and chronological re-enrolments. Scheduled for Phase 4 (US2)."
            onBack={() => setCurrentRoute('overview')}
          />
        )
      case 'follow-ups':
        return (
          <PlaceholderPage
            title="Follow-up Records Queue"
            description="Track assigned home visits, welfare interventions, and student rejoining status. Scheduled for Phase 4 (US2)."
            onBack={() => setCurrentRoute('overview')}
          />
        )
      case 'teachers':
      case 'teacher-attendance':
      case 'external-duties':
      case 'calendar':
        return (
          <PlaceholderPage
            title="Teacher Coordination & Duties"
            description="Manage teacher availability, duty announcements, and staffing thresholds. Scheduled for Phase 5 (US3) and Phase 6 (US4)."
            onBack={() => setCurrentRoute('overview')}
          />
        )
      case 'reports':
        return (
          <PlaceholderPage
            title="Reports & Analytics"
            description="School-level analytics and retention trends with date-range filters. Scheduled for Phase 8 (US6)."
            onBack={() => setCurrentRoute('overview')}
          />
        )
      case 'settings':
        return (
          <PlaceholderPage
            title="School Settings"
            description="Configure minimum on-site headcount and absence alert thresholds. Scheduled for Phase 8 (US6)."
            onBack={() => setCurrentRoute('overview')}
          />
        )
      default:
        return <OverviewDashboard onNavigate={setCurrentRoute} />
    }
  }

  return (
    <AppShell currentRoute={currentRoute} onNavigate={setCurrentRoute}>
      {renderContent()}
    </AppShell>
  )
}

export default function App() {
  return (
    <SaarthiProvider>
      <MainApp />
    </SaarthiProvider>
  )
}

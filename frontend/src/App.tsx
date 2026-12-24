// Saarthi Application Root & Routing (T021, T047)
// Cites: spec.md FR-130, FR-131, FR-132, SC-002, SC-007, Constitution Principle I & II

import { useState } from 'react'
import { SaarthiProvider } from '@/context/SaarthiContext'
import { useSaarthi } from '@/context/useSaarthi'
import { LoginView } from '@/components/auth/LoginView'
import { AppShell } from '@/components/layout/AppShell'
import { OverviewDashboard } from '@/components/dashboard/OverviewDashboard'
import { AttendanceSheet } from '@/components/students/AttendanceSheet'
import { StudentList } from '@/components/students/StudentList'
import { StudentProfile } from '@/components/students/StudentProfile'
import { FollowUpQueue } from '@/components/students/FollowUpQueue'
import { TeacherList } from '@/components/teachers/TeacherList'
import { TeacherAttendanceSheet } from '@/components/teachers/TeacherAttendanceSheet'
import { TeacherProfile } from '@/components/teachers/TeacherProfile'
import { ExternalActivityList } from '@/components/teachers/ExternalActivityList'
import { ActivityCalendar } from '@/components/teachers/ActivityCalendar'
import { StudentReports } from '@/components/reports/StudentReports'
import { TeacherReports } from '@/components/reports/TeacherReports'
import { SettingsView } from '@/components/settings/SettingsView'
import { Tabs, TabList, TabTrigger, TabPanel } from '@/components/ui/tabs'

function ReportsWorkspace() {
  return (
    <Tabs defaultTab="students">
      <TabList aria-label="Report categories">
        <TabTrigger tabId="students">Student Analytics</TabTrigger>
        <TabTrigger tabId="teachers">Teacher Availability & Staffing</TabTrigger>
      </TabList>
      <TabPanel tabId="students">
        <StudentReports />
      </TabPanel>
      <TabPanel tabId="teachers">
        <TeacherReports />
      </TabPanel>
    </Tabs>
  )
}

function MainApp() {
  const [currentRoute, setCurrentRoute] = useState('overview')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [profileReturnRoute, setProfileReturnRoute] = useState('students')
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null)

  const openStudentProfile = (studentId: string, returnRoute: string) => {
    setSelectedStudentId(studentId)
    setProfileReturnRoute(returnRoute)
    setCurrentRoute('student-profile')
  }

  const openTeacherProfile = (teacherId: string) => {
    setSelectedTeacherId(teacherId)
    setCurrentRoute('teacher-profile')
  }

  const renderContent = () => {
    switch (currentRoute) {
      case 'overview':
        return (
          <OverviewDashboard
            onNavigate={setCurrentRoute}
            onSelectStudent={(studentId) => openStudentProfile(studentId, 'overview')}
          />
        )
      case 'student-attendance':
        return <AttendanceSheet />
      case 'students':
        return (
          <StudentList onSelectStudent={(studentId) => openStudentProfile(studentId, 'students')} />
        )
      case 'student-profile':
        return selectedStudentId ? (
          <StudentProfile
            studentId={selectedStudentId}
            backLabel={
              profileReturnRoute === 'follow-ups'
                ? 'Back to Follow-up Records'
                : profileReturnRoute === 'dropouts'
                  ? 'Back to Dropout & Re-enrolment'
                  : profileReturnRoute === 'overview'
                    ? 'Back to Overview'
                    : 'Back to Student Directory'
            }
            onBack={() => setCurrentRoute(profileReturnRoute)}
          />
        ) : (
          <StudentList onSelectStudent={(studentId) => openStudentProfile(studentId, 'students')} />
        )
      case 'dropouts':
        return (
          <StudentList onSelectStudent={(studentId) => openStudentProfile(studentId, 'dropouts')} />
        )
      case 'follow-ups':
        return (
          <FollowUpQueue
            onSelectStudent={(studentId) => openStudentProfile(studentId, 'follow-ups')}
          />
        )
      case 'teachers':
        return (
          <TeacherList
            onSelectTeacher={openTeacherProfile}
            onOpenAttendance={() => setCurrentRoute('teacher-attendance')}
          />
        )
      case 'teacher-profile':
        return selectedTeacherId ? (
          <TeacherProfile
            teacherId={selectedTeacherId}
            onBack={() => setCurrentRoute('teachers')}
          />
        ) : (
          <TeacherList
            onSelectTeacher={openTeacherProfile}
            onOpenAttendance={() => setCurrentRoute('teacher-attendance')}
          />
        )
      case 'teacher-attendance':
        return (
          <TeacherAttendanceSheet
            onBack={() => setCurrentRoute('teachers')}
          />
        )
      case 'external-duties':
        return (
          <ExternalActivityList
            onOpenCalendar={() => setCurrentRoute('calendar')}
          />
        )
      case 'calendar':
        return (
          <ActivityCalendar
            onOpenActivities={() => setCurrentRoute('external-duties')}
          />
        )
      case 'reports':
        return <ReportsWorkspace />
      case 'settings':
        return <SettingsView />
      default:
        return (
          <OverviewDashboard
            onNavigate={setCurrentRoute}
            onSelectStudent={(studentId) => openStudentProfile(studentId, 'overview')}
          />
        )
    }
  }

  return (
    <AppShell currentRoute={currentRoute} onNavigate={setCurrentRoute}>
      {renderContent()}
    </AppShell>
  )
}

function AuthGate() {
  const { authStatus } = useSaarthi()

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-4">
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold text-[var(--color-primary-dark)]">Saarthi</p>
          <p className="text-sm text-[var(--color-muted)]">Verifying your session...</p>
        </div>
      </div>
    )
  }

  if (authStatus === 'unauthenticated') {
    return <LoginView />
  }

  return <MainApp />
}

export default function App() {
  return (
    <SaarthiProvider>
      <AuthGate />
    </SaarthiProvider>
  )
}

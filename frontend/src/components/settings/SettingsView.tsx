// Saarthi School Settings View (T046)
// Cites: spec.md FR-007, FR-022, FR-121
// Allows Authorised School Lead to configure minimum on-site teacher headcount,
// school name, and irregular absence alert parameters. Strictly blocked for non-leads and volunteers.

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { defaultSettings } from '@/data/mockSettings'
import { AccessDenied } from '@/components/common/AccessDenied'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Settings,
  ShieldCheck,
  Users,
  AlertTriangle,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { cn } from 'cn'

export interface SettingsViewProps {
  className?: string
}

export function SettingsView({ className }: SettingsViewProps) {
  const { currentUser, settings, teachers, updateSettings } = useSaarthi()

  const isLead = currentUser.isAuthorisedSchoolLead && currentUser.category === 'teacher'

  const [schoolName, setSchoolName] = useState(settings.schoolName)
  const [minHeadcount, setMinHeadcount] = useState(String(settings.minimumStaffingHeadcount))
  const [consecutiveDays, setConsecutiveDays] = useState(
    String(settings.irregularAbsenceConsecutiveDays),
  )
  const [rollingDays, setRollingDays] = useState(String(settings.irregularAbsenceRollingDays))
  const [rollingWindowDays, setRollingWindowDays] = useState(
    String(settings.irregularAbsenceRollingWindowDays),
  )
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  )

  if (!isLead) {
    return (
      <AccessDenied
        title="School Settings Restricted"
        message="Only an Authorised School Lead can configure school-wide staffing thresholds and irregular absence parameters (FR-007)."
      />
    )
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()

    const parsedHeadcount = Number(minHeadcount)
    const parsedConsecutive = Number(consecutiveDays)
    const parsedRolling = Number(rollingDays)
    const parsedWindow = Number(rollingWindowDays)

    const result = updateSettings({
      schoolName: schoolName.trim(),
      minimumStaffingHeadcount: parsedHeadcount,
      irregularAbsenceConsecutiveDays: parsedConsecutive,
      irregularAbsenceRollingDays: parsedRolling,
      irregularAbsenceRollingWindowDays: parsedWindow,
    })

    if (!result.success) {
      setFeedback({ type: 'error', message: result.error })
      return
    }

    setFeedback({
      type: 'success',
      message: `School settings saved. Minimum on-site headcount is now ${parsedHeadcount} teacher(s).`,
    })
  }

  const handleResetDefaults = () => {
    const result = updateSettings(defaultSettings)
    if (!result.success) {
      setFeedback({ type: 'error', message: result.error })
      return
    }
    setSchoolName(defaultSettings.schoolName)
    setMinHeadcount(String(defaultSettings.minimumStaffingHeadcount))
    setConsecutiveDays(String(defaultSettings.irregularAbsenceConsecutiveDays))
    setRollingDays(String(defaultSettings.irregularAbsenceRollingDays))
    setRollingWindowDays(String(defaultSettings.irregularAbsenceRollingWindowDays))
    setFeedback({
      type: 'success',
      message: 'Settings restored to approved school defaults.',
    })
  }

  return (
    <div className={cn('flex flex-col gap-6 max-w-3xl', className)}>
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)] tracking-tight flex items-center gap-2">
            <Settings className="size-6 text-[var(--color-primary)]" aria-hidden="true" />
            <span>School Governance Settings</span>
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            Configure minimum on-site teacher staffing thresholds and student irregular-absence alert parameters.
          </p>
        </div>
        <Badge variant="outline" className="w-fit flex items-center gap-1 text-xs">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          <span>Authorised School Lead</span>
        </Badge>
      </div>

      {/* ─── Feedback Banner ─── */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center gap-2.5 rounded-xl border p-3.5 text-xs sm:text-sm',
            feedback.type === 'success'
              ? 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10 text-[var(--color-success)]'
              : 'border-[var(--color-error)]/30 bg-[var(--color-error)]/10 text-[var(--color-error)]',
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* ─── General & Staffing Threshold Card (FR-121) ─── */}
        <Card className="p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
            <Users className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                School Identity & Teacher Staffing Threshold
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Triggers staffing warnings on overview and external duty confirmation when available teachers fall below this count.
              </p>
            </div>
          </div>

          <Input
            id="settings-school-name"
            label="School Name"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <Input
              id="settings-min-headcount"
              type="number"
              min={1}
              max={Math.max(20, teachers.length)}
              step={1}
              label="Minimum On-Site Teacher Headcount"
              description={`Current faculty roster: ${teachers.length} teachers (Default: ${defaultSettings.minimumStaffingHeadcount})`}
              value={minHeadcount}
              onChange={(e) => setMinHeadcount(e.target.value)}
              required
            />

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs space-y-1">
              <div className="font-semibold text-[var(--color-text)]">Live Policy Preview</div>
              <p className="text-[var(--color-muted)] leading-relaxed">
                If an external activity or leave reduces on-site staff below{' '}
                <strong className="text-[var(--color-text)]">{minHeadcount || '—'}</strong> teacher(s), confirmation requires a recorded School Lead override reason (FR-102, FR-104).
              </p>
            </div>
          </div>
        </Card>

        {/* ─── Irregular Attendance Threshold Card (FR-022) ─── */}
        <Card className="p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
            <AlertTriangle className="size-5 text-[var(--color-accent)]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                Irregular Attendance Alert Parameters
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Flags enrolled students for proactive teacher follow-up. Never automatically classifies a student as dropped out (FR-023).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="settings-consecutive-days"
              type="number"
              min={1}
              max={30}
              step={1}
              label="Consecutive Absences"
              description={`Default: ${defaultSettings.irregularAbsenceConsecutiveDays} days`}
              value={consecutiveDays}
              onChange={(e) => setConsecutiveDays(e.target.value)}
              required
            />

            <Input
              id="settings-rolling-days"
              type="number"
              min={1}
              max={60}
              step={1}
              label="Rolling Total Absences"
              description={`Default: ${defaultSettings.irregularAbsenceRollingDays} days`}
              value={rollingDays}
              onChange={(e) => setRollingDays(e.target.value)}
              required
            />

            <Input
              id="settings-rolling-window"
              type="number"
              min={1}
              max={180}
              step={1}
              label="Rolling Window (Days)"
              description={`Default: ${defaultSettings.irregularAbsenceRollingWindowDays} days`}
              value={rollingWindowDays}
              onChange={(e) => setRollingWindowDays(e.target.value)}
              required
            />
          </div>
        </Card>

        {/* ─── Action Footer ─── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>Reset to Defaults</span>
          </Button>

          <Button
            type="submit"
            size="sm"
            className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white flex items-center gap-1.5"
          >
            <Save className="size-4" aria-hidden="true" />
            <span>Save Settings</span>
          </Button>
        </div>
      </form>
    </div>
  )
}

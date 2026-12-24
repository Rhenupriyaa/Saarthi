// Saarthi Staffing Headcount Meter Widget (T032)
// Cites: spec.md FR-120, FR-121, FR-122, Constitution Principle IV (Zero Silent Drift)
// Calculates available on-site staff vs minimum threshold and displays status badge / warning.

import { useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { calculateTeacherAvailability, getTodayDateString } from '@/lib/calculations'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react'
import { cn } from 'cn'

export interface StaffingMeterProps {
  date?: string
  additionalDutyTeacherCount?: number
  className?: string
  compact?: boolean
}

export function StaffingMeter({
  date = getTodayDateString(),
  additionalDutyTeacherCount = 0,
  className,
  compact = false,
}: StaffingMeterProps) {
  const { teachers, teacherAttendance, leaves, activities, assignments, settings } = useSaarthi()

  const activityDatesMap = useMemo(() => {
    const map = new Map<string, { startDate: string; endDate: string }>()
    for (const act of activities) {
      map.set(act.id, { startDate: act.startDate, endDate: act.endDate })
    }
    return map
  }, [activities])

  const attendanceEntries = useMemo(() => {
    return teacherAttendance[date] || []
  }, [teacherAttendance, date])

  const activeTeachersCount = useMemo(
    () => teachers.filter((t) => t.isActive !== false).length,
    [teachers],
  )

  const availability = useMemo(() => {
    return calculateTeacherAvailability(
      date,
      activeTeachersCount,
      attendanceEntries,
      leaves,
      assignments,
      activityDatesMap,
      settings,
    )
  }, [date, activeTeachersCount, attendanceEntries, leaves, assignments, activityDatesMap, settings])

  // If calculating with hypothetical additional teachers assigned to an external duty:
  const adjustedPresent = Math.max(0, availability.presentOnSite - additionalDutyTeacherCount)
  const threshold = settings.minimumStaffingHeadcount
  const isTriggered = threshold > 0 && adjustedPresent < threshold
  const deficit = Math.max(0, threshold - adjustedPresent)

  // Progress percentage (handle threshold === 0 safely)
  const percentOfThreshold =
    threshold <= 0 ? 100 : Math.min(100, Math.round((adjustedPresent / threshold) * 100))
  const isWarning = isTriggered && percentOfThreshold >= 70
  const isCritical = isTriggered && !isWarning

  if (compact) {
    return (
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium',
          isTriggered
            ? 'border-[var(--color-error)]/30 bg-[var(--color-error)]/10 text-[var(--color-error)]'
            : 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10 text-[var(--color-success)]',
          className,
        )}
      >
        {isTriggered ? (
          <AlertTriangle className="size-4 shrink-0 text-[var(--color-error)]" />
        ) : (
          <CheckCircle2 className="size-4 shrink-0 text-[var(--color-success)]" />
        )}
        <span>
          On-site: <strong>{adjustedPresent}</strong> / {settings.minimumStaffingHeadcount} min required
        </span>
        {isTriggered && (
          <Badge variant="risk" className="ml-auto text-[10px] py-0">
            Deficit: -{deficit}
          </Badge>
        )}
      </div>
    )
  }

  return (
    <Card className={cn('border', isTriggered ? 'border-[var(--color-error)]' : 'border-[var(--color-border)]', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-[var(--color-primary)]" />
            <CardTitle className="text-sm font-semibold text-[var(--color-text)]">
              On-Site Teacher Staffing Meter
            </CardTitle>
          </div>
          <Badge
            variant={isTriggered ? 'risk' : 'success'}
            className="text-xs font-semibold"
          >
            {isTriggered ? `Warning: Understaffed (-${deficit})` : 'Adequately Staffed'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Metric Bar */}
        <div>
          <div className="flex justify-between text-xs text-[var(--color-muted)] mb-1">
            <span>
              Available On-Site: <strong className="text-[var(--color-text)]">{adjustedPresent}</strong>
            </span>
            <span>
              Minimum Threshold: <strong className="text-[var(--color-text)]">{settings.minimumStaffingHeadcount}</strong>
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--color-border)] overflow-hidden">
            <div
              className={cn(
                'h-full transition-all duration-300',
                isCritical
                  ? 'bg-[var(--color-error)]'
                  : isWarning
                    ? 'bg-[var(--color-warning)]'
                    : 'bg-[var(--color-success)]',
              )}
              style={{ width: `${percentOfThreshold}%` }}
            />
          </div>
        </div>

        {/* Breakdown Row */}
        <div className="grid grid-cols-4 gap-2 pt-1 border-t border-[var(--color-border)] text-center text-xs">
          <div>
            <div className="text-[var(--color-muted)] text-[10px]">Total Staff</div>
            <div className="font-semibold text-[var(--color-text)]">{teachers.length}</div>
          </div>
          <div>
            <div className="text-[var(--color-muted)] text-[10px]">External Duty</div>
            <div className="font-semibold text-[var(--color-text)]">
              {availability.onExternalDuty + additionalDutyTeacherCount}
            </div>
          </div>
          <div>
            <div className="text-[var(--color-muted)] text-[10px]">On Leave</div>
            <div className="font-semibold text-[var(--color-text)]">{availability.onLeave}</div>
          </div>
          <div>
            <div className="text-[var(--color-muted)] text-[10px]">Absent</div>
            <div className="font-semibold text-[var(--color-text)]">{availability.absent}</div>
          </div>
        </div>

        {/* Warning callout if triggered */}
        {isTriggered && (
          <div className="flex items-start gap-2 rounded-md bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 p-2.5 text-xs text-[var(--color-error)]">
            <ShieldAlert className="size-4 shrink-0 mt-0.5" />
            <div>
              <strong>Staffing Warning (FR-102):</strong> On-site faculty count ({adjustedPresent}) is below the required minimum of {settings.minimumStaffingHeadcount}. School operations risk disruption. Confirmation requires an Authorised School Lead override.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

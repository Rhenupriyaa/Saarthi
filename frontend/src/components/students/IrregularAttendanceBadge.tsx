// Saarthi Irregular Attendance Indicator Badge (T020)
// Cites: spec.md FR-022, FR-023, SC-007, Constitution Principle VIII

import { useMemo } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { calculateStudentAbsenceAlert } from '@/lib/calculations'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle } from 'lucide-react'
import { cn } from 'cn'

export interface IrregularAttendanceBadgeProps {
  studentId: string
  showCounts?: boolean
  className?: string
}

export function IrregularAttendanceBadge({
  studentId,
  showCounts = false,
  className,
}: IrregularAttendanceBadgeProps) {
  const { studentAttendance, settings, currentUser } = useSaarthi()

  // Volunteers must never see individual student welfare indicators (Principle VIII)
  const isVolunteer = currentUser.category === 'volunteer'

  const alertResult = useMemo(() => {
    if (isVolunteer) return null
    const allEntries = Object.values(studentAttendance).flat()
    return calculateStudentAbsenceAlert(studentId, allEntries, settings)
  }, [isVolunteer, studentAttendance, studentId, settings])

  if (!alertResult || !alertResult.hasAlert) {
    return null
  }

  return (
    <Badge
      variant="warning"
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold text-xs py-1 px-2.5 shadow-2xs border-[var(--color-accent)]',
        className,
      )}
      title={`Irregular attendance prompt: ${alertResult.consecutiveCount} consecutive / ${alertResult.rollingCount} rolling absences in 30 days. Needs teacher follow-up.`}
    >
      <AlertTriangle className="size-3.5 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
      <span>Irregular Attendance • Follow-up Needed</span>
      {showCounts && (
        <span className="text-[10px] opacity-80 font-normal">
          ({alertResult.consecutiveCount} consec. / {alertResult.rollingCount} in 30d)
        </span>
      )}
    </Badge>
  )
}

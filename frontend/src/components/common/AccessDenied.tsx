// Saarthi Access Denied / Privacy Boundary Guard Component
// Cites: spec.md FR-004, SC-007, Constitution Principle VIII

import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface AccessDeniedProps {
  title?: string
  message?: string
  onReturnHome?: () => void
}

export function AccessDenied({
  title = 'Access Restricted',
  message = 'You do not have permission to view individual student information or records. In accordance with student privacy protection policies, this area is restricted to authorised school staff.',
  onReturnHome,
}: AccessDeniedProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-white p-8 sm:p-12 text-center shadow-xs max-w-lg mx-auto my-8">
      <div className="flex size-14 items-center justify-center rounded-full bg-[var(--color-error)]/10 text-[var(--color-error)] mb-4">
        <ShieldAlert className="size-8" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-[var(--color-text)] mb-2">
        {title}
      </h2>
      <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-6">
        {message}
      </p>
      {onReturnHome && (
        <Button
          type="button"
          variant="outline"
          onClick={onReturnHome}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Return to Overview</span>
        </Button>
      )}
    </div>
  )
}

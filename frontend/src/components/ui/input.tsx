// Input — Saarthi UI primitive (T010)
// Accessible: label + optional description via aria-describedby.

import { cn } from 'cn'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  description?: string
  error?: string
}

function Input({
  className,
  label,
  description,
  error,
  id,
  ...props
}: InputProps) {
  const descId = description ? `${id}-desc` : undefined
  const errId = error ? `${id}-err` : undefined
  const ariaDescBy = [descId, errId].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-[var(--color-text)]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        aria-describedby={ariaDescBy}
        aria-invalid={!!error}
        className={cn(
          'h-9 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:border-[var(--color-primary)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-[var(--color-error)] focus-visible:ring-[var(--color-error)]',
          className,
        )}
        {...props}
      />
      {description && !error && (
        <p id={descId} className="text-xs text-[var(--color-muted)]">
          {description}
        </p>
      )}
      {error && (
        <p id={errId} className="text-xs text-[var(--color-error)]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export { Input }

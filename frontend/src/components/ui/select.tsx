// Select — Saarthi UI primitive (T010)
// Native <select> wrapper. Styled consistently, accessible by default.

import { cn } from 'cn'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  description?: string
  error?: string
  options?: SelectOption[]
}

function Select({
  className,
  label,
  description,
  error,
  id,
  options,
  children,
  ...props
}: SelectProps) {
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
      <select
        id={id}
        aria-describedby={ariaDescBy}
        aria-invalid={!!error}
        className={cn(
          'h-9 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm text-[var(--color-text)] transition-colors appearance-none',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:border-[var(--color-primary)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-[var(--color-error)] focus-visible:ring-[var(--color-error)]',
          'bg-[url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%238A97A8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")] bg-no-repeat bg-[center_right_0.75rem] pr-8',
          className,
        )}
        {...props}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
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

export { Select }

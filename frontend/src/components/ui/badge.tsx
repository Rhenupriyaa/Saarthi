// Badge — Saarthi UI primitive (T010)
// Uses CVA + cn. No external deps beyond existing packages.

import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--color-primary)] text-white',
        risk:
          'border-transparent bg-[var(--color-error)] text-white',
        success:
          'border-transparent bg-[var(--color-success)] text-white',
        info:
          'border-transparent bg-[var(--color-info)] text-white',
        warning:
          'border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-text)]',
        muted:
          'border-[var(--color-border)] bg-transparent text-[var(--color-muted)]',
        outline:
          'border-[var(--color-primary)] bg-transparent text-[var(--color-primary)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }

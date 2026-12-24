// Badge — Saarthi UI primitive (T010)
// Uses CVA + cn. No external deps beyond existing packages.

import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-150',
  {
    variants: {
      variant: {
        default:
          'border-[var(--color-primary)]/25 bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
        risk:
          'border-[var(--color-error)]/25 bg-[#F9E8E7] text-[#8E2A25]',
        success:
          'border-[var(--color-success)]/25 bg-[#E7F0EA] text-[#2F5239]',
        info:
          'border-[var(--color-info)]/25 bg-[#EBF1F7] text-[#355678]',
        warning:
          'border-[var(--color-accent)]/30 bg-[#FBF3E4] text-[#8A5A16]',
        muted:
          'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-muted)]',
        outline:
          'border-[var(--color-primary)]/40 bg-transparent text-[var(--color-primary-dark)]',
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

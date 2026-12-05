/*
 * From Dashboardblocks `status-label` (MIT, original in third-party/dashboardblocks/original). Changed: the tones
 * use the colours of our theme (success, warning, destructive, info) instead of Tailwind's palette, and the text
 * is at least 16 px.
 */
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type StatusTone = 'good' | 'warning' | 'bad' | 'info' | 'neutral'

const statusToneClasses: Record<StatusTone, string> = {
  bad: 'text-destructive',
  good: 'text-success',
  info: 'text-info',
  neutral: 'text-muted-foreground',
  warning: 'text-warning',
}

interface StatusLabelProps extends ComponentProps<'span'> {
  /** Drawn before the label in a badge, in place of the dot. */
  indicator?: ReactNode
  tone: StatusTone
  /** `badge` for a status that stands on its own; `text` for one inside a sentence. @default 'badge' */
  variant?: 'badge' | 'text'
}

function StatusLabel({
  children,
  className,
  indicator,
  tone,
  variant = 'badge',
  ...props
}: StatusLabelProps) {
  return (
    <span
      data-slot="status-label"
      data-tone={tone}
      data-variant={variant}
      className={cn(
        'font-medium',
        variant === 'badge'
          ? 'inline-flex h-fit w-fit items-center gap-1.5 rounded-md border px-2 py-0.5 text-base [&_svg]:size-4 [&_svg]:shrink-0'
          : 'text-base',
        statusToneClasses[tone],
        className,
      )}
      {...props}
    >
      {variant === 'badge' &&
        (indicator ?? <span aria-hidden className="size-2 shrink-0 rounded-full bg-current" />)}
      {children}
    </span>
  )
}

export { StatusLabel, statusToneClasses }
export type { StatusLabelProps, StatusTone }

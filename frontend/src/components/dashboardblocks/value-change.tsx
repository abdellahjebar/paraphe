/*
 * From Dashboardblocks `value-change` (MIT, original in third-party/dashboardblocks/original). Changed: the words
 * read to screen readers ("from", "to") are given by the page, in French, instead of written here.
 */
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ValueChangeProps extends Omit<ComponentProps<'span'>, 'children'> {
  from: ReactNode
  to: ReactNode
  /** Read before the old value, such as "avant :". */
  fromLabel: string
  /** Read before the new value, such as "maintenant :". */
  toLabel: string
}

function ValueChange({ className, from, to, fromLabel, toLabel, ...props }: ValueChangeProps) {
  return (
    <span data-slot="value-change" className={cn('tabular-nums', className)} {...props}>
      <span className="sr-only">{fromLabel} </span>
      <span className="text-muted-foreground line-through decoration-1">{from}</span>{' '}
      <span className="whitespace-nowrap">
        <span aria-hidden className="text-muted-foreground">
          →
        </span>
        <span className="sr-only"> {toLabel}</span> <span className="font-medium">{to}</span>
      </span>
    </span>
  )
}

export { ValueChange }
export type { ValueChangeProps }

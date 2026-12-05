/*
 * From Dashboardblocks `block-state` (MIT, original in third-party/dashboardblocks/original). Kept: the two
 * loading placeholders. Left out: the state context, the empty and error texts (English) and the data hook,
 * which the page does with TanStack Query.
 */
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-md bg-muted motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

function SkeletonText({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block h-[0.8em] max-w-full animate-pulse rounded-sm bg-muted align-middle motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton, SkeletonText }

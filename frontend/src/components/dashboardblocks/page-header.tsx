/*
 * From Dashboardblocks `page-header` (MIT, original in third-party/dashboardblocks/original). Kept: the header, its
 * row and the heading with a badge and a description. Left out: actions, key numbers, back link, tabs and menu,
 * with their English labels. Changed: the description is at least 16 px.
 */
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

function PageHeader({ children, className }: { children: ReactNode; className?: string }) {
  return <header className={cn('@container/page-header flex flex-col gap-4', className)}>{children}</header>
}

function PageHeaderRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 @2xl/page-header:flex-row @2xl/page-header:items-start @2xl/page-header:justify-between',
        className,
      )}
    >
      {children}
    </div>
  )
}

interface PageHeaderHeadingProps {
  badge?: ReactNode
  className?: string
  description?: ReactNode
  media?: ReactNode
  title: ReactNode
  wrap?: boolean
}

function PageHeaderHeading({
  badge,
  className,
  description,
  media,
  title,
  wrap = false,
}: PageHeaderHeadingProps) {
  return (
    <div className={cn('flex min-w-0 items-start gap-3', className)}>
      {media}
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1
            className={cn(
              'text-2xl font-semibold tracking-tight',
              wrap ? 'break-words text-balance' : 'truncate',
            )}
          >
            {title}
          </h1>
          {badge}
        </div>
        {description && <p className="text-muted-foreground text-base text-pretty">{description}</p>}
      </div>
    </div>
  )
}

export { PageHeader, PageHeaderHeading, PageHeaderRow }
export type { PageHeaderHeadingProps }

/*
 * From Dashboardblocks `record-detail` (MIT, original in third-party/dashboardblocks/original). Kept: the list of
 * labelled properties. Left out: the layout, sections, headline number and placeholder, which bring the KPI
 * primitives. Changed: text at least 16 px, and the label goes above its value on a narrow screen.
 */
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

function PropertyList({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('grid gap-3 text-base', className)}>{children}</dl>
}

function Property({
  children,
  className,
  label,
}: {
  children: ReactNode
  className?: string
  label: ReactNode
}) {
  return (
    <div className={cn('grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start sm:gap-3', className)}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words whitespace-pre-wrap">{children}</dd>
    </div>
  )
}

export { Property, PropertyList }

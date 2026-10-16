import type { ReactNode } from 'react'

interface PageHeaderProps {
  /** The one and only heading of level 1 of the page. */
  title: string
  /** A trail of where the page is, above the title. */
  breadcrumb?: ReactNode
  /** What can be done on the page, on the right of the title. */
  actions?: ReactNode
}

/** The top of every page of the application: where it is, what it is, what can be done. */
export function PageHeader({ title, breadcrumb, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 space-y-3">
      {breadcrumb}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl leading-snug font-semibold">{title}</h1>
        {actions}
      </div>
    </header>
  )
}

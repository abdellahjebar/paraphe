import type { ReactNode } from 'react'

/**
 * The first thing a keyboard user reaches: a way past the header, straight to the content (WCAG 2.4.1).
 * Invisible until it has the focus.
 */
export function SkipLink({ targetId, children }: { targetId: string; children: ReactNode }) {
  return (
    <a
      href={`#${targetId}`}
      onClick={(event) => {
        event.preventDefault()
        document.getElementById(targetId)?.focus()
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground focus:no-underline"
    >
      {children}
    </a>
  )
}

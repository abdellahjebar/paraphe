/*
 * From Dashboardblocks `comments`, its `CommentComposer` (MIT, original in third-party/dashboardblocks/original).
 * Kept: the text box with a bar under it for a note and the buttons, Control or Command and Enter to send, Escape
 * to cancel. Left out: mentions, avatars, threads and reactions; its own form, so that the comment is sent with the
 * rest of a form (the form state, the error and the kept text are the form's). Changed: 16 px text everywhere
 * (decision 10), the text box grows with what is typed, and every word comes from the page.
 */
import type { ComponentProps, KeyboardEvent, ReactNode } from 'react'
import { InputGroup, InputGroupAddon, InputGroupTextarea } from '@/components/ui/input-group'

interface CommentComposerProps extends Omit<ComponentProps<'textarea'>, 'children'> {
  /** On the bar under the text, at the start: such as how many characters are used. */
  footer?: ReactNode
  /** On the bar under the text, at the end: the buttons. */
  actions?: ReactNode
  /** Escape cancels, such as a change of an answer already given. */
  onCancel?: () => void
}

function CommentComposer({
  actions,
  className,
  footer,
  onCancel,
  onKeyDown,
  ...textarea
}: CommentComposerProps) {
  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    } else if (event.key === 'Escape' && onCancel) {
      event.preventDefault()
      onCancel()
    }
  }

  return (
    <InputGroup className={className}>
      <InputGroupTextarea
        {...textarea}
        onKeyDown={keyDown}
        className="min-h-28 px-3 text-base md:text-base"
      />
      <InputGroupAddon align="block-end" className="flex-wrap gap-2 border-t pt-2">
        <div className="flex-1 shrink-0 text-base font-normal whitespace-nowrap">{footer}</div>
        <div className="ms-auto flex flex-wrap items-center justify-end gap-2">{actions}</div>
      </InputGroupAddon>
    </InputGroup>
  )
}

export { CommentComposer }
export type { CommentComposerProps }

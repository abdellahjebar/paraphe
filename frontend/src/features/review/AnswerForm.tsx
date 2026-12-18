import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { FormAlert } from '@/components/app/FormAlert'
import { Announcements, useAnnouncements } from '@/components/dashboardblocks/announcements'
import { ChoiceCards } from '@/components/dashboardblocks/choice-cards'
import { CommentComposer } from '@/components/dashboardblocks/comment-composer'
import { type FormErrors, useSimpleForm } from '@/components/dashboardblocks/forms'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { formatCount } from '@/features/review/format'
import { COMMENT_MAX_LENGTH, type StatusOption } from '@/features/review/reviewerApi'
import { errorMessage } from '@/lib/messages.fr'
import { REVIEWER } from '@/lib/texts.fr'

export type AnswerValues = { statusCode: string; comment: string }

interface AnswerFormProps {
  /** The answers offered, already in the order they are shown. */
  statuses: readonly StatusOption[]
  initial: AnswerValues
  /** Names the group of answers: the heading of the section. */
  labelledBy: string
  /** Sends the answer. Resolves to the fields the server refused, or throws when nothing was recorded. */
  onSend: (values: AnswerValues) => Promise<FormErrors<AnswerValues> | void>
  /** The first real gesture on the page: an answer chosen. */
  onFirstGesture: () => void
  /** Offered when an answer was already given: back to it without sending. */
  onCancel?: () => void
  /** Puts the focus on the chosen answer when the form opens, after "Modifier ma réponse". */
  focusOnMount?: boolean
}

/** Screen readers hear what is left only near the limit, and only once typing stops. */
const ANNOUNCE_FROM = 500
const ANNOUNCE_AFTER_MS = 1000

/**
 * The answer and its comment, sent together with one button. The choice is laid out like the Dashboardblocks block
 * `forms-06` (cards in a real radio group, a line of detail under each, the form state hook of `forms`); the comment
 * box is the `CommentComposer` of `comments`, with the count and the button on its bar. Checked when sent: a field
 * in error says why under itself and takes the focus (decision 38). Nothing typed is ever cleared: when the answer
 * did not leave, the message says so and the button sends it again.
 */
export function AnswerForm({
  statuses,
  initial,
  labelledBy,
  onSend,
  onFirstGesture,
  onCancel,
  focusOnMount = false,
}: AnswerFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const sending = useRef(false)
  const [sendError, setSendError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)
  const [said, announce] = useAnnouncements()
  const hintId = useId()
  const shortcutId = useId()

  const form = useSimpleForm<AnswerValues>({
    defaultValues: initial,
    validate: ({ statusCode, comment }) => ({
      statusCode: statusCode ? undefined : REVIEWER.answerRequired,
      comment:
        comment.length > COMMENT_MAX_LENGTH
          ? REVIEWER.commentTooLong(formatCount(COMMENT_MAX_LENGTH))
          : undefined,
    }),
    onSubmit: onSend,
  })

  const length = form.values.comment.length
  const left = COMMENT_MAX_LENGTH - length

  useEffect(() => {
    if (left > ANNOUNCE_FROM) return
    const timer = setTimeout(
      () =>
        announce(
          left >= 0 ? REVIEWER.commentRemaining(formatCount(left)) : REVIEWER.commentOver(formatCount(-left)),
        ),
      ANNOUNCE_AFTER_MS,
    )
    return () => clearTimeout(timer)
  }, [left, announce])

  useEffect(() => {
    if (focusOnMount) formRef.current?.querySelector<HTMLInputElement>('input[type=radio]:checked')?.focus()
  }, [focusOnMount])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // One answer at a time: a second press while the first is on its way changes nothing.
    if (sending.current) return
    sending.current = true
    setSendError(null)
    let sent = false
    try {
      sent = await form.submit()
    } catch (error) {
      setSendError(error)
      setAttempt((count) => count + 1)
    } finally {
      // Once sent, the form is done: it stays closed to a second press until the page shows the answer.
      if (!sent) sending.current = false
    }
  }

  const choice = form.select('statusCode')
  const comment = form.field('comment')
  const commentError = form.error('comment')

  return (
    <form ref={formRef} noValidate onSubmit={send} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <ChoiceCards
          {...choice}
          aria-labelledby={labelledBy}
          onValueChange={(value) => {
            onFirstGesture()
            choice.onValueChange(value)
          }}
          options={statuses.map((status) => ({
            value: status.code,
            title: status.label,
            description: REVIEWER.effectHint[status.effect],
          }))}
        />
        <FieldError {...form.error('statusCode')} className="text-base" />
      </div>

      <Field>
        <FieldLabel htmlFor={comment.id} className="text-base">
          {REVIEWER.commentLabel}
        </FieldLabel>
        <FieldDescription id={hintId} className="text-base">
          {REVIEWER.commentHint}
        </FieldDescription>
        <CommentComposer
          {...comment}
          aria-describedby={[hintId, shortcutId, comment['aria-describedby']].filter(Boolean).join(' ')}
          onCancel={onCancel}
          footer={
            <span aria-hidden className={left < 0 ? 'font-medium text-destructive' : 'tabular-nums'}>
              {REVIEWER.commentCount(formatCount(length), formatCount(COMMENT_MAX_LENGTH))}
            </span>
          }
          actions={
            <>
              {onCancel && (
                <Button type="button" variant="ghost" onClick={onCancel} className="h-11 px-4 text-base">
                  {REVIEWER.cancelChange}
                </Button>
              )}
              <Button type="submit" aria-disabled={form.isSubmitting} className="h-11 px-5 text-base">
                {form.isSubmitting ? (
                  <>
                    <Spinner aria-hidden="true" /> {REVIEWER.sending}
                  </>
                ) : (
                  REVIEWER.submit
                )}
              </Button>
            </>
          }
        />
        {/* w-px!: Field makes its direct sr-only children as wide as their sentence, which scrolls the page sideways. */}
        <span id={shortcutId} className="sr-only w-px!">
          {REVIEWER.shortcutHint}
        </span>
        <FieldError {...commentError} className="text-base" />
      </Field>

      {sendError !== null && (
        <FormAlert key={attempt}>
          <p className="text-base">
            <strong>{REVIEWER.sendErrorTitle}.</strong> {errorMessage(sendError)} {REVIEWER.keptHint}
          </p>
        </FormAlert>
      )}
      <Announcements said={said} />
    </form>
  )
}

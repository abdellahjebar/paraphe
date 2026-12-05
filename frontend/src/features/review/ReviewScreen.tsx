import { FileTextIcon, TriangleAlertIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Details } from '@/components/dashboardblocks/details'
import { PageHeader, PageHeaderHeading } from '@/components/dashboardblocks/page-header'
import { StatusLabel } from '@/components/dashboardblocks/status-label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import { AnswerForm, type AnswerValues } from '@/features/review/AnswerForm'
import { EFFECT_TONE, formatDate } from '@/features/review/format'
import { RecordedAnswer } from '@/features/review/RecordedAnswer'
import {
  documentUrl,
  isUnusableLink,
  sortStatuses,
  useGiveOpinion,
  useMarkSeen,
  type ReviewerPageData,
} from '@/features/review/reviewerApi'
import { isApiError } from '@/lib/api/errors'
import { errorMessage } from '@/lib/messages.fr'
import { REVIEWER } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'

interface ReviewScreenProps {
  token: string
  page: ReviewerPageData
  /** The server refused the link while the page was open: read the page again, which then says so. */
  onLinkRefused: () => void
}

const EMPTY: AnswerValues = { statusCode: '', comment: '' }

/**
 * The reviewer's one page (decision 54): the document, the plan to open, then the answer, as a form the first time
 * and as the answer kept afterwards, which can be changed while the link is valid.
 */
export function ReviewScreen({ token, page, onLinkRefused }: ReviewScreenProps) {
  const statuses = useMemo(() => sortStatuses(page.availableStatuses), [page.availableStatuses])
  const [sent, setSent] = useState<NonNullable<ReviewerPageData['myLastOpinion']> | null>(null)
  // Once accepted, the answer just sent is shown until the page, read again, brings the one the server kept: the form
  // never comes back in between, where a second press would send it twice.
  const [kept, setKept] = useState(page.myLastOpinion)
  if (page.myLastOpinion !== kept) {
    setKept(page.myLastOpinion)
    setSent(null)
  }
  const opinion = sent ?? page.myLastOpinion
  const [editing, setEditing] = useState(opinion === null)
  const [previousLabel, setPreviousLabel] = useState<string>()
  const [focusAnswer, setFocusAnswer] = useState(false)
  // Where the focus goes once the screen has changed. Kept until the element is there: after a send, the answer
  // kept by the server arrives a render later than the end of the form.
  const pendingFocus = useRef<'confirmation' | 'change' | null>(null)
  const confirmationRef = useRef<HTMLDivElement>(null)
  const changeRef = useRef<HTMLButtonElement>(null)
  const headingId = useId()

  const markSeen = useMarkSeen(token)
  const seenSent = useRef(false)
  const giveOpinion = useGiveOpinion(token)

  /** Said to the server once, after the first real gesture, never on load: a mail scanner opens links too. */
  function firstGesture() {
    if (seenSent.current) return
    seenSent.current = true
    markSeen.mutate()
  }

  useEffect(() => {
    const target =
      pendingFocus.current === 'confirmation'
        ? confirmationRef.current
        : pendingFocus.current === 'change'
          ? changeRef.current
          : null
    if (!target) return
    target.focus()
    pendingFocus.current = null
  })

  async function send(values: AnswerValues) {
    try {
      await giveOpinion.mutateAsync(values)
    } catch (error) {
      if (isUnusableLink(error)) {
        onLinkRefused()
        return
      }
      if (isApiError(error) && error.code === 'UNKNOWN_STATUS') return { statusCode: errorMessage(error) }
      throw error
    }
    setPreviousLabel(opinion?.statusLabel)
    setSent({
      statusCode: values.statusCode,
      statusLabel: statuses.find((status) => status.code === values.statusCode)?.label ?? values.statusCode,
      comment: values.comment.trim() || null,
      givenAt: new Date().toISOString(),
      enteredByOther: false,
    })
    pendingFocus.current = 'confirmation'
    setEditing(false)
  }

  const tone = opinion
    ? EFFECT_TONE[statuses.find((s) => s.code === opinion.statusCode)?.effect ?? 'INFORMATIVE']
    : 'neutral'

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:py-10">
      <PageHeader>
        <PageHeaderHeading
          wrap
          title={page.documentTitle}
          badge={
            page.revisionSuperseded && <StatusLabel tone="warning">{REVIEWER.supersededBadge}</StatusLabel>
          }
          description={
            <Details>
              <span>{REVIEWER.revision(page.revisionLabel)}</span>
              <span>{REVIEWER.linkValidUntil(formatDate(page.linkExpiresAt))}</span>
            </Details>
          }
        />
      </PageHeader>

      {page.revisionSuperseded && (
        <Alert role="note" className="border-warning/40 bg-warning-muted">
          <TriangleAlertIcon aria-hidden="true" className="text-warning" />
          <AlertTitle className="text-base">{REVIEWER.supersededTitle}</AlertTitle>
          <AlertDescription className="text-base text-foreground">{REVIEWER.supersededText}</AlertDescription>
        </Alert>
      )}

      <a
        href={documentUrl(token)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={firstGesture}
        className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-fit px-5 text-base no-underline')}
      >
        <FileTextIcon aria-hidden="true" />
        {REVIEWER.openPlan}
        <span className="sr-only">, {REVIEWER.newTab}</span>
      </a>

      <section aria-labelledby={headingId} className="flex flex-col gap-4">
        <h2 id={headingId} className="text-xl font-semibold">
          {REVIEWER.answerTitle}
        </h2>
        {editing || !opinion ? (
          <AnswerForm
            statuses={statuses}
            initial={opinion ? { statusCode: opinion.statusCode, comment: opinion.comment ?? '' } : EMPTY}
            labelledBy={headingId}
            onSend={send}
            onFirstGesture={firstGesture}
            focusOnMount={focusAnswer}
            onCancel={
              opinion
                ? () => {
                    pendingFocus.current = 'change'
                    setEditing(false)
                  }
                : undefined
            }
          />
        ) : (
          <RecordedAnswer
            opinion={opinion}
            tone={tone}
            previousLabel={previousLabel}
            confirmationRef={confirmationRef}
            changeRef={changeRef}
            onChange={() => {
              setPreviousLabel(undefined)
              setEditing(true)
              setFocusAnswer(true)
            }}
          />
        )}
      </section>
    </main>
  )
}

import { TriangleAlertIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Details } from '@/components/dashboardblocks/details'
import { PageHeader, PageHeaderHeading } from '@/components/dashboardblocks/page-header'
import { StatusLabel } from '@/components/dashboardblocks/status-label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AnswerForm, type AnswerValues } from '@/features/review/AnswerForm'
import { EFFECT_TONE, formatDate } from '@/features/review/format'
import { PlanBody } from '@/features/review/PlanBody'
import { PlanCard } from '@/features/review/PlanCard'
import { RecordedAnswer } from '@/features/review/RecordedAnswer'
import {
  isUnusableLink,
  sortStatuses,
  useGiveOpinion,
  useMarkSeen,
  usePlanFile,
  type ReviewerPageData,
} from '@/features/review/reviewerApi'
import { useMediaQuery } from '@/hooks/use-media-query'
import { isApiError } from '@/lib/api/errors'
import { errorMessage } from '@/lib/messages.fr'
import { REVIEWER } from '@/lib/texts.fr'

interface ReviewScreenProps {
  token: string
  page: ReviewerPageData
  /** The server refused the link while the page was open: read the page again, which then says so. */
  onLinkRefused: () => void
}

/** From this width the plan and the answer sit side by side. */
const WIDE = '(min-width: 64rem)'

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
  const answerHeading = useRef<HTMLHeadingElement>(null)

  // The plan: read at once on a wide screen, where it is shown; on a phone, when the reviewer opens it.
  const wide = useMediaQuery(WIDE)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [wanted, setWanted] = useState(false)
  const plan = usePlanFile(token, wide || wanted)
  const [pages, setPages] = useState<number>()
  const [drawFailed, setDrawFailed] = useState(false)
  const planFailed = plan.isError || drawFailed

  const markSeen = useMarkSeen(token)
  const seenSent = useRef(false)
  const giveOpinion = useGiveOpinion(token)

  /** Said to the server once, after the first real gesture, never on load: a mail scanner opens links too. */
  function firstGesture() {
    if (seenSent.current) return
    seenSent.current = true
    markSeen.mutate()
  }

  /** Where "Répondre" leads: the answer, whatever it shows (the form, or the answer kept). */
  function goToAnswer() {
    answerHeading.current?.focus()
    answerHeading.current?.scrollIntoView?.({ block: 'start' })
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
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:py-10 lg:max-w-6xl">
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

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        {wide ? (
          <PlanBody
            token={token}
            file={plan.data}
            failed={planFailed}
            onLoaded={setPages}
            onFailed={() => setDrawFailed(true)}
            onGesture={firstGesture}
            className="rounded-lg border"
            areaClassName="h-[calc(100dvh-14rem)] min-h-96"
          />
        ) : (
          <PlanCard
            token={token}
            open={viewerOpen}
            onOpenChange={(open) => {
              if (open) {
                firstGesture()
                setWanted(true)
              }
              setViewerOpen(open)
            }}
            file={plan.data}
            failed={planFailed}
            pages={pages}
            onLoaded={setPages}
            onFailed={() => setDrawFailed(true)}
            onGesture={firstGesture}
            onAnswer={goToAnswer}
          />
        )}

        <section aria-labelledby={headingId} className="flex flex-col gap-4 lg:sticky lg:top-6">
          <h2 ref={answerHeading} id={headingId} tabIndex={-1} className="text-xl font-semibold outline-none">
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
      </div>
    </main>
  )
}

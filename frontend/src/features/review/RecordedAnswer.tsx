import { CircleCheckIcon } from 'lucide-react'
import type { Ref } from 'react'
import { Property, PropertyList } from '@/components/dashboardblocks/record-detail'
import { StatusLabel, type StatusTone } from '@/components/dashboardblocks/status-label'
import { ValueChange } from '@/components/dashboardblocks/value-change'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { formatDate, formatTime } from '@/features/review/format'
import type { ReviewerPageData } from '@/features/review/reviewerApi'
import { REVIEWER } from '@/lib/texts.fr'

type Opinion = NonNullable<ReviewerPageData['myLastOpinion']>

interface RecordedAnswerProps {
  opinion: Opinion
  tone: StatusTone
  /** The answer it replaced, when it was just changed on this page. */
  previousLabel?: string
  onChange: () => void
  /** The confirmation, which takes the focus once an answer is sent. */
  confirmationRef?: Ref<HTMLDivElement>
  /** The "Modifier" button, which takes the focus back when a change is cancelled. */
  changeRef?: Ref<HTMLButtonElement>
}

/**
 * The answer the server kept, said in plain words and left on screen (decision 46): when, which answer, which
 * comment. The list of properties comes from the Dashboardblocks primitive `record-detail`, the coloured answer
 * from `status-label`, and a change of answer is shown old then new with `value-change`.
 */
export function RecordedAnswer({
  opinion,
  tone,
  previousLabel,
  onChange,
  confirmationRef,
  changeRef,
}: RecordedAnswerProps) {
  const changed = previousLabel !== undefined && previousLabel !== opinion.statusLabel
  return (
    <div className="flex flex-col gap-6">
      <Alert
        ref={confirmationRef}
        role="status"
        tabIndex={-1}
        className="border-success/40 bg-success-muted text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <CircleCheckIcon aria-hidden="true" className="text-success" />
        <AlertTitle className="text-base">{REVIEWER.recordedTitle}</AlertTitle>
        <AlertDescription className="text-base text-foreground">
          {REVIEWER.recordedAt(formatDate(opinion.givenAt), formatTime(opinion.givenAt))}
        </AlertDescription>
      </Alert>

      <PropertyList>
        <Property label={REVIEWER.summaryAnswer}>
          {changed ? (
            <ValueChange
              from={previousLabel}
              to={opinion.statusLabel}
              fromLabel={REVIEWER.changedFrom}
              toLabel={REVIEWER.changedTo}
            />
          ) : (
            <StatusLabel tone={tone} variant="text">
              {opinion.statusLabel}
            </StatusLabel>
          )}
        </Property>
        <Property label={REVIEWER.summaryComment}>
          {opinion.comment ? (
            opinion.comment
          ) : (
            <span className="text-muted-foreground">{REVIEWER.noComment}</span>
          )}
        </Property>
      </PropertyList>

      {opinion.enteredByOther && <p className="text-base text-muted-foreground">{REVIEWER.enteredByOther}</p>}

      <div className="flex flex-col items-start gap-3">
        <p className="text-base text-muted-foreground">{REVIEWER.recordedHint}</p>
        <Button ref={changeRef} variant="outline" onClick={onChange} className="h-11 px-5 text-base">
          {REVIEWER.change}
        </Button>
      </div>
    </div>
  )
}

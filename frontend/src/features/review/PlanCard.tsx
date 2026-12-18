import { DownloadIcon, EyeIcon, XIcon } from 'lucide-react'
import { useRef } from 'react'
import { Details } from '@/components/dashboardblocks/details'
import { FileKindIcon } from '@/components/dashboardblocks/file-kind-icon'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { formatFileSize } from '@/features/review/format'
import { PlanBody } from '@/features/review/PlanBody'
import { documentUrl } from '@/features/review/reviewerApi'
import { REVIEWER } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'

interface PlanCardProps {
  token: string
  open: boolean
  onOpenChange: (open: boolean) => void
  file: Blob | undefined
  failed: boolean
  pages: number | undefined
  onLoaded: (pages: number) => void
  onFailed: () => void
  onGesture: () => void
  /** The reviewer chose to answer: the viewer is closed and the answer is where the focus goes. */
  onAnswer: () => void
}

/**
 * The plan on a phone: a card with what is known of the file, and a full-screen viewer that always keeps a "Répondre"
 * button in reach. The pages and the size are known once the plan has been read, so the card says only the format
 * before (reading the plan is written in the audit log: it is not read to fill a card).
 */
export function PlanCard({
  token,
  open,
  onOpenChange,
  file,
  failed,
  pages,
  onLoaded,
  onFailed,
  onGesture,
  onAnswer,
}: PlanCardProps) {
  const answering = useRef(false)
  const opener = useRef<HTMLButtonElement>(null)
  const facts = pages && file ? REVIEWER.planDetails(pages, formatFileSize(file.size)) : undefined

  return (
    <>
      <section className="flex flex-col gap-4 rounded-lg border p-4">
        <div className="flex items-center gap-3">
          <FileKindIcon size="lg" />
          <div className="flex min-w-0 flex-col">
            <h2 className="text-base font-semibold">{REVIEWER.planTitle}</h2>
            <Details className="text-base text-muted-foreground">
              <span>{REVIEWER.planKind}</span>
              {facts && <span>{facts}</span>}
            </Details>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button ref={opener} className="h-11 px-5 text-base" onClick={() => onOpenChange(true)}>
            <EyeIcon aria-hidden="true" />
            {REVIEWER.openPlan}
          </Button>
          <a
            href={documentUrl(token)}
            download
            onClick={onGesture}
            className={cn(buttonVariants({ variant: 'outline' }), 'h-11 px-5 text-base no-underline')}
          >
            <DownloadIcon aria-hidden="true" />
            {REVIEWER.downloadPlan}
          </a>
        </div>
      </section>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            // The viewer is opened by a button that is not its trigger: the focus goes back to it by hand.
            event.preventDefault()
            if (answering.current) {
              answering.current = false
              onAnswer()
            } else {
              opener.current?.focus()
            }
          }}
          className="top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:max-w-none"
        >
          <div className="flex items-center justify-between gap-3 border-b p-2 ps-4">
            <DialogTitle className="text-base">{REVIEWER.planTitle}</DialogTitle>
            <DialogClose asChild>
              <Button variant="outline" className="h-11 px-4 text-base">
                <XIcon aria-hidden="true" />
                {REVIEWER.closePlan}
              </Button>
            </DialogClose>
          </div>
          <div className="flex min-h-0 flex-1 flex-col p-2">
            <PlanBody
              token={token}
              file={file}
              failed={failed}
              onLoaded={onLoaded}
              onFailed={onFailed}
              onGesture={onGesture}
              className="min-h-0 flex-1 rounded-md border"
            />
          </div>
          <div className="border-t bg-background p-3">
            <Button
              className="h-12 w-full text-base"
              onClick={() => {
                answering.current = true
                onOpenChange(false)
              }}
            >
              {REVIEWER.answer}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

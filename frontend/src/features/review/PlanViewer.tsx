import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, MinusIcon, PlusIcon } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Skeleton } from '@/components/dashboardblocks/block-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { PlanErrorBoundary } from '@/features/review/PlanErrorBoundary'
import { documentUrl } from '@/features/review/reviewerApi'
import { REVIEWER } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'

// PDF.js is the heaviest part of the page: it is loaded when a plan is about to be drawn, not before.
const PdfPages = lazy(() => import('@/features/review/PdfPages'))

const ZOOMS = [1, 1.5, 2, 3] as const
const FALLBACK_WIDTH = 600

interface PlanViewerProps {
  /** The reviewer's link: the plan can always be downloaded from here (decision 54). */
  token: string
  file: Blob
  /** Said once the plan is read, with its page count. */
  onLoaded?: (pages: number) => void
  /** The plan cannot be drawn. */
  onFailed: () => void
  /** The reviewer used a control: the first time counts as the first gesture on the page. */
  onGesture?: () => void
  className?: string
  /** Where the page is drawn: its own scrolling area, which the caller sizes. */
  areaClassName?: string
}

/**
 * The plan, one page at a time, with its controls: the page before and after, the zoom. The page changes with the
 * buttons or with the Page up and Page down keys; the arrows keep scrolling a zoomed page.
 */
export function PlanViewer({
  token,
  file,
  onLoaded,
  onFailed,
  onGesture,
  className,
  areaClassName,
}: PlanViewerProps) {
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState<number>()
  const [zoomIndex, setZoomIndex] = useState(0)
  const [drawn, setDrawn] = useState(false)
  const [available, setAvailable] = useState(FALLBACK_WIDTH)
  const area = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = area.current
    if (!element) return
    const measure = () => setAvailable(Math.max(240, Math.floor(element.clientWidth) - 2) || FALLBACK_WIDTH)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const zoom = ZOOMS[zoomIndex] ?? 1
  const last = pages ?? 1

  function go(next: number) {
    onGesture?.()
    setPage(Math.min(last, Math.max(1, next)))
    area.current?.scrollTo?.({ top: 0, left: 0 })
  }

  function loaded(count: number) {
    setPages(count)
    onLoaded?.(count)
  }

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="flex flex-wrap items-center gap-2 border-b bg-background p-2">
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={REVIEWER.previousPage}
          disabled={page <= 1}
          onClick={() => go(page - 1)}
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <p role="status" className="min-w-28 text-center text-base">
          {pages ? REVIEWER.pageOf(page, pages) : REVIEWER.planLoading}
        </p>
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={REVIEWER.nextPage}
          disabled={!pages || page >= last}
          onClick={() => go(page + 1)}
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
        <span className="ms-auto flex items-center gap-2">
          <a
            href={documentUrl(token)}
            download
            aria-label={REVIEWER.downloadPlan}
            title={REVIEWER.downloadPlan}
            onClick={onGesture}
            className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'size-11 no-underline')}
          >
            <DownloadIcon aria-hidden="true" />
          </a>
          <Button
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={REVIEWER.zoomOut}
            disabled={zoomIndex === 0}
            onClick={() => {
              onGesture?.()
              setZoomIndex(zoomIndex - 1)
            }}
          >
            <MinusIcon aria-hidden="true" />
          </Button>
          <span className="min-w-12 text-center text-base">{REVIEWER.zoomLevel(Math.round(zoom * 100))}</span>
          <Button
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={REVIEWER.zoomIn}
            disabled={zoomIndex === ZOOMS.length - 1}
            onClick={() => {
              onGesture?.()
              setZoomIndex(zoomIndex + 1)
            }}
          >
            <PlusIcon aria-hidden="true" />
          </Button>
        </span>
      </div>
      {/* A scrollable area must take the focus to be scrolled by keyboard; Page up and Page down turn its pages. */}
      {/* eslint-disable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={area}
        tabIndex={0}
        role="region"
        aria-label={REVIEWER.planTitle}
        onKeyDown={(event) => {
          if (event.key === 'PageDown') {
            event.preventDefault()
            go(page + 1)
          } else if (event.key === 'PageUp') {
            event.preventDefault()
            go(page - 1)
          }
        }}
        className={cn('relative min-h-0 flex-1 overflow-auto bg-muted/40', areaClassName)}
      >
        {/* eslint-enable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions */}
        {!drawn && <Skeleton className="absolute inset-4 h-auto" />}
        <div className="mx-auto w-fit" aria-hidden={!drawn}>
          <PlanErrorBoundary onError={onFailed}>
            <Suspense fallback={null}>
              <PdfPages
                file={file}
                pageNumber={page}
                width={Math.round(available * zoom)}
                label={REVIEWER.pageImage(page, last)}
                onLoaded={(count) => {
                  loaded(count)
                  setDrawn(true)
                }}
                onFailed={onFailed}
              />
            </Suspense>
          </PlanErrorBoundary>
        </div>
      </div>
    </div>
  )
}

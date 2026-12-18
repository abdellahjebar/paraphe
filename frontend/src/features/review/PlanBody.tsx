import { Skeleton } from '@/components/dashboardblocks/block-state'
import { PlanUnavailable } from '@/features/review/PlanUnavailable'
import { PlanViewer } from '@/features/review/PlanViewer'
import { REVIEWER } from '@/lib/texts.fr'

interface PlanBodyProps {
  token: string
  /** The plan, once read. */
  file: Blob | undefined
  /** The plan could not be read or drawn. */
  failed: boolean
  onLoaded: (pages: number) => void
  onFailed: () => void
  onGesture: () => void
  className?: string
  areaClassName?: string
}

/** What the plan area shows: the plan being read, the plan, or the way to read it elsewhere. */
export function PlanBody({
  token,
  file,
  failed,
  onLoaded,
  onFailed,
  onGesture,
  className,
  areaClassName,
}: PlanBodyProps) {
  if (failed) return <PlanUnavailable token={token} />
  if (!file) {
    return (
      <div role="status" className={className}>
        <span className="sr-only">{REVIEWER.planLoading}</span>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }
  return (
    <PlanViewer
      token={token}
      file={file}
      onLoaded={onLoaded}
      onFailed={onFailed}
      onGesture={onGesture}
      className={className}
      areaClassName={areaClassName}
    />
  )
}

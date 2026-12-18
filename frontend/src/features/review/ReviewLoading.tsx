import { Skeleton, SkeletonText } from '@/components/dashboardblocks/block-state'
import { REVIEWER } from '@/lib/texts.fr'

/** The shape of the page while it loads, so nothing jumps when it arrives; said once to screen readers. */
export function ReviewLoading() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:py-10">
      <p role="status" className="sr-only">
        {REVIEWER.loading}
      </p>
      <div className="flex flex-col gap-2">
        <SkeletonText className="h-7 w-64" />
        <SkeletonText className="w-48" />
      </div>
      <Skeleton className="h-11 w-44" />
      <div className="flex flex-col gap-3">
        <SkeletonText className="h-6 w-36" />
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-16 w-full" />
        ))}
      </div>
    </main>
  )
}

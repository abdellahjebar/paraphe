import { DownloadIcon, ExternalLinkIcon, TriangleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import { documentUrl } from '@/features/review/reviewerApi'
import { REVIEWER } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'

/**
 * The plan cannot be drawn here (decisions 29 and 54): it can still be downloaded or opened in the device's own
 * viewer, and the answer is never blocked.
 */
export function PlanUnavailable({ token }: { token: string }) {
  const link = cn(buttonVariants({ variant: 'outline' }), 'h-11 px-5 text-base no-underline')
  return (
    <Alert role="status" className="border-warning/40 bg-warning-muted">
      <TriangleAlertIcon aria-hidden="true" className="text-warning" />
      <AlertDescription className="flex flex-col gap-3 text-base text-foreground">
        <p>{REVIEWER.planUnavailable}</p>
        <div className="flex flex-wrap gap-3">
          <a href={documentUrl(token)} download className={link}>
            <DownloadIcon aria-hidden="true" />
            {REVIEWER.downloadPlan}
          </a>
          <a href={documentUrl(token)} target="_blank" rel="noopener noreferrer" className={link}>
            <ExternalLinkIcon aria-hidden="true" />
            {REVIEWER.openInDeviceViewer}
            <span className="sr-only">, {REVIEWER.newTab}</span>
          </a>
        </div>
      </AlertDescription>
    </Alert>
  )
}

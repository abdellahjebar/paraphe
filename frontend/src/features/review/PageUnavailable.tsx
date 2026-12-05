import { RefreshCwIcon } from 'lucide-react'
import { Logo } from '@/components/app/Logo'
import { ErrorPageLayout } from '@/components/dashboardblocks/error-pages'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/messages.fr'
import { REVIEWER } from '@/lib/texts.fr'

interface PageUnavailableProps {
  error: unknown
  onRetry: () => void
  retrying: boolean
}

/**
 * The page could not be read: no network, or the server failed. From the Dashboardblocks block `error-pages-03`
 * (MIT, original in third-party/dashboardblocks/original): the title, the sentence and the retry button that turns
 * while it tries are kept. Left out: the code 500, the error ID, the time, the support e-mail, the status page and
 * the technical details, which mean nothing to a reviewer on a site.
 */
export function PageUnavailable({ error, onRetry, retrying }: PageUnavailableProps) {
  return (
    <ErrorPageLayout
      brand={<Logo />}
      focusOnMount
      title={REVIEWER.errorTitle}
      description={errorMessage(error)}
    >
      <div>
        <Button
          aria-disabled={retrying}
          onClick={() => !retrying && onRetry()}
          className="h-11 px-5 text-base"
        >
          <RefreshCwIcon
            aria-hidden
            className={retrying ? 'animate-spin motion-reduce:animate-none' : undefined}
          />
          {REVIEWER.retry}
        </Button>
      </div>
    </ErrorPageLayout>
  )
}

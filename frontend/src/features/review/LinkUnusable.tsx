import { Logo } from '@/components/app/Logo'
import { ErrorPageLayout } from '@/components/dashboardblocks/error-pages'
import { REVIEWER } from '@/lib/texts.fr'

/**
 * The link no longer opens anything: expired, revoked, replaced or cut short. From the Dashboardblocks block
 * `error-pages-05` (MIT, original in third-party/dashboardblocks/original): its frame and its plain title and
 * sentence are kept. Left out: the sign-in link and the other account, since a reviewer has no account, and the
 * reason, which the server does not give (decision 26).
 */
export function LinkUnusable() {
  return (
    <ErrorPageLayout
      brand={<Logo />}
      focusOnMount
      title={REVIEWER.unusableTitle}
      description={REVIEWER.unusableText}
    />
  )
}

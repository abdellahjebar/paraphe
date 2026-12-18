import { useParams } from 'react-router'
import { LinkUnusable } from '@/features/review/LinkUnusable'
import { PageUnavailable } from '@/features/review/PageUnavailable'
import { ReviewLoading } from '@/features/review/ReviewLoading'
import { ReviewScreen } from '@/features/review/ReviewScreen'
import { isUnusableLink, useReviewerPage } from '@/features/review/reviewerApi'
import { REVIEWER } from '@/lib/texts.fr'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/**
 * The page a reviewer opens from their personal link. Public: no session is asked about. The token in the address
 * is the only credential; it is sent to our own `/r/` API and nowhere else, and never shown. The tab title stays
 * neutral (decision 28), so a shared screen or a history does not name the document.
 */
export function ReviewPage() {
  useDocumentTitle(REVIEWER.pageTitle)
  const { token = '' } = useParams()
  const page = useReviewerPage(token)

  if (page.isPending) return <ReviewLoading />
  if (page.isError && (isUnusableLink(page.error) || !page.data)) {
    return isUnusableLink(page.error) ? (
      <LinkUnusable />
    ) : (
      <PageUnavailable error={page.error} retrying={page.isFetching} onRetry={() => void page.refetch()} />
    )
  }
  return <ReviewScreen token={token} page={page.data} onLinkRefused={() => void page.refetch()} />
}

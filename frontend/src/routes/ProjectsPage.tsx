import { PageHeader } from '@/components/app/PageHeader'
import { useSessionUser } from '@/features/auth/guards'
import { COMING } from '@/lib/texts.fr'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/** A placeholder: the list of sites arrives with the next step. */
export function ProjectsPage() {
  const user = useSessionUser()
  useDocumentTitle(COMING.projectsTitle)

  return (
    <>
      <PageHeader title={COMING.projectsTitle} />
      <p className="text-muted-foreground">
        {user.displayName}, {COMING.text.toLowerCase()}
      </p>
    </>
  )
}

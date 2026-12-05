import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { Logo } from '@/components/app/Logo'
import { SkipLink } from '@/components/app/SkipLink'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { HOME_PATH, useSessionUser } from '@/features/auth/guards'
import { MainNav } from '@/features/shell/MainNav'
import { MobileNav } from '@/features/shell/MobileNav'
import { UserMenu } from '@/features/shell/UserMenu'
import { SHELL } from '@/lib/texts.fr'

const CONTENT_ID = 'contenu'

/**
 * What surrounds every page of a signed-in contractor: a skip link, the header with the navigation and the
 * person's menu, and the content. The reviewer's page and the first password change are outside it.
 */
export function AppLayout() {
  const { pathname } = useLocation()
  // Passed on to the pages: an Outlet only hands its own context to the one below it.
  const user = useSessionUser()
  const content = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // On a page change the focus goes to the content, so a keyboard or screen reader user starts at the top of the
  // new page instead of on a link that no longer exists. Not on the first load: the browser has its own start.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    content.current?.focus()
  }, [pathname])

  return (
    <TooltipProvider>
      <SkipLink targetId={CONTENT_ID}>{SHELL.skipToContent}</SkipLink>
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <MobileNav />
          <Link
            to={HOME_PATH}
            aria-label={SHELL.home}
            className="rounded-md px-2 py-2 text-foreground no-underline"
          >
            {/* The link already says where it goes (aria-label): the logo inside is decoration. */}
            <Logo decorative className="h-7" />
          </Link>
          <nav aria-label={SHELL.mainNavigation} className="ms-4 hidden md:block">
            <MainNav />
          </nav>
          <div className="ms-auto">
            <UserMenu />
          </div>
        </div>
      </header>
      <main id={CONTENT_ID} ref={content} tabIndex={-1} className="mx-auto max-w-6xl p-4 outline-none sm:p-6">
        <Outlet context={user} />
      </main>
      <Toaster />
    </TooltipProvider>
  )
}

import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppLayout } from '@/app/AppLayout'
import { RequireSession } from '@/features/auth/guards'
import { initialsOf } from '@/features/shell/UserMenu'
import { THEME_KEY } from '@/lib/theme/theme'
import { CSRF_COOKIE } from '@/lib/api/client'
import { createQueryClient } from '@/lib/query'
import { SESSION_KEY, setLoginReason } from '@/features/auth/session'
import { accessibilityViolations } from '@/test/axe'

const USER = {
  id: '5f0f5b7e-1c6e-4f0f-8f3e-0a6f2d7e9c11',
  email: 'khawla@exemple.test',
  displayName: 'Khawla Lafrid',
  mustChangePassword: false,
  sessionIdleTimeoutSeconds: 3600,
}

function Page({ title }: { title: string }) {
  return (
    <>
      <h1>{title}</h1>
      <Link to="/projets/autre">Aller plus loin</Link>
    </>
  )
}

const routes: RouteObject[] = [
  {
    element: <RequireSession />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/projets', element: <Page title="Mes chantiers" /> },
          { path: '/projets/autre', element: <Page title="Autre page" /> },
        ],
      },
    ],
  },
  { path: '/connexion', element: <h1>Connexion</h1> },
]

function setup(path = '/projets') {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      document.cookie = `${CSRF_COOKIE}=token; path=/`
      if (new URL(request.url).pathname === '/api/auth/logout') return new Response(null, { status: 204 })
      return new Response(JSON.stringify(USER), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }),
  )
  const client = createQueryClient()
  client.setQueryData(SESSION_KEY, USER)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { client, router, user: userEvent.setup(), ...view }
}

describe('AppLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    setLoginReason(undefined)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('makes the skip link the first thing the keyboard reaches, and it leads to the content', async () => {
    const { user } = setup()

    await user.tab()
    const skip = screen.getByRole('link', { name: 'Aller au contenu' })
    expect(skip).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('has the landmarks a screen reader looks for, each once', () => {
    setup()

    expect(screen.getAllByRole('banner')).toHaveLength(1)
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(
      screen.getAllByRole('navigation', { name: 'Navigation principale' }).length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('has no automatic accessibility violation', async () => {
    const { container } = setup()
    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('marks the page one is on, in the markup and not by colour alone', () => {
    setup()

    const current = screen.getAllByRole('link', { name: 'Chantiers' })[0]
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current).toHaveClass('font-semibold')
  })

  it('moves the focus to the content when the page changes, but not on the first load', async () => {
    const { user } = setup()
    expect(screen.getByRole('main')).not.toHaveFocus()

    await user.click(screen.getByRole('link', { name: 'Aller plus loin' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Autre page' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
  })

  it('opens the account menu by keyboard, with the name, the address and the three themes', async () => {
    const { user } = setup()
    const trigger = screen.getByRole('button', { name: 'Menu du compte, Khawla Lafrid' })

    trigger.focus()
    await user.keyboard('{Enter}')

    const menu = await screen.findByRole('menu')
    expect(within(menu).getByText(/Connecté en tant que khawla@exemple\.test/)).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: 'Clair' })).toBeChecked()
    expect(within(menu).getByRole('menuitemradio', { name: 'Sombre' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: 'Système' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Se déconnecter' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('switches to the dark theme from the menu and remembers it', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /Menu du compte/ }))

    await user.click(await screen.findByRole('menuitemradio', { name: 'Sombre' }))

    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('signs out from the menu and says so on the sign-in page', async () => {
    const { user, router } = setup()
    await user.click(screen.getByRole('button', { name: /Menu du compte/ }))

    await user.click(await screen.findByRole('menuitem', { name: 'Se déconnecter' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/connexion'))
    expect(router.state.location.state).toMatchObject({ reason: 'signedOut' })
  })

  it('opens the navigation in a panel on a narrow screen and closes it when a link is followed', async () => {
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
    const panel = await screen.findByRole('dialog', { name: 'Menu' })
    expect(within(panel).getByRole('navigation', { name: 'Navigation principale' })).toBeInTheDocument()

    await user.click(within(panel).getByRole('link', { name: 'Chantiers' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument())
  })

  it('writes the initials of a name for the avatar', () => {
    expect(initialsOf('Khawla Lafrid')).toBe('KL')
    expect(initialsOf('khawla')).toBe('K')
    expect(initialsOf('  ')).toBe('?')
    expect(initialsOf('Jean Pierre de la Tour')).toBe('JP')
  })
})

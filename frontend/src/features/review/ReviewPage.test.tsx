import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import type { ReviewerPageData } from '@/features/review/reviewerApi'
import { createQueryClient } from '@/lib/query'
import { ReviewPage } from '@/routes/ReviewPage'
import { accessibilityViolations } from '@/test/axe'

/** axe reads the whole page: give it room on a busy machine, where the default 5 seconds can run out. */
const AXE_TIMEOUT = 15_000

const TOKEN = 'un-jeton-de-test-0123456789abcdefghijklmnopqrs'
const PAGE: ReviewerPageData = {
  documentTitle: 'Plan d’étaiement',
  revisionLabel: 'B',
  revisionSequence: 2,
  revisionSuperseded: false,
  linkExpiresAt: '2027-01-04T14:31:05Z',
  availableStatuses: [
    { code: 'NC', label: 'Non conforme', effect: 'BLOCKING' },
    { code: 'REF', label: 'Refusé', effect: 'BLOCKING' },
    { code: 'VAO', label: 'Visé avec observations', effect: 'APPROVING_WITH_RESERVES' },
    { code: 'VPI', label: 'Visé pour information', effect: 'INFORMATIVE' },
    { code: 'VSO', label: 'Visé sans observation', effect: 'APPROVING' },
  ],
  myLastOpinion: null,
}
const ANSWERED: ReviewerPageData = {
  ...PAGE,
  myLastOpinion: {
    statusCode: 'VAO',
    statusLabel: 'Visé avec observations',
    comment: 'Reprendre la file 3.',
    givenAt: '2026-12-05T13:31:00Z',
    enteredByOther: false,
  },
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

type Answer = (request: Request) => Response | Promise<Response>

/** A fake reviewer API. Each answer can be replaced; every request is kept, with its body. */
function server(answers: { page?: Answer; seen?: Answer; opinion?: Answer } = {}) {
  const requests: { method: string; path: string; body?: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname
      const text = request.method === 'POST' ? await request.clone().text() : ''
      requests.push({ method: request.method, path, body: text ? JSON.parse(text) : undefined })
      if (path === `/r/${TOKEN}/seen`) return answers.seen?.(request) ?? new Response(null, { status: 204 })
      if (path === `/r/${TOKEN}/opinion`)
        return answers.opinion?.(request) ?? json(200, { recorded: true, revisionSuperseded: false })
      if (path === `/r/${TOKEN}`) return answers.page?.(request) ?? json(200, PAGE)
      return json(404, { status: 404, code: 'NOT_FOUND' })
    }),
  )
  return requests
}

function open() {
  const router = createMemoryRouter([{ path: '/relecture/:token', Component: ReviewPage }], {
    initialEntries: [`/relecture/${TOKEN}`],
  })
  const view = render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...view, user: userEvent.setup() }
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name })
const answers = () => screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))
const posts = (requests: ReturnType<typeof server>, end: string) =>
  requests.filter((request) => request.method === 'POST' && request.path.endsWith(end))

describe('reviewer page', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('says it is loading, then shows the document and the answers, most favourable first', async () => {
    server()
    open()

    expect(screen.getByRole('status')).toHaveTextContent('Chargement du document en cours')
    await heading('Plan d’étaiement')
    expect(screen.getByText('Indice B')).toBeInTheDocument()
    expect(screen.getByText(/Lien valable jusqu’au 4 janvier 2027/)).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Votre réponse' })).toBeInTheDocument()
    expect(answers()).toEqual(['VSO', 'VAO', 'VPI', 'NC', 'REF'])
    expect(screen.getByRole('radio', { name: 'Non conforme' })).toHaveAccessibleDescription(
      /ne peut pas être visé en l’état/,
    )
    expect(document.title).toBe('Relecture – Paraphe')
  })

  it('opens the plan in a new tab, from our own origin', async () => {
    server()
    open()

    const link = await screen.findByRole('link', { name: 'Ouvrir le plan, nouvel onglet' })
    expect(link).toHaveAttribute('href', `/r/${TOKEN}/document`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('never shows the link itself', async () => {
    server()
    open()
    await heading('Plan d’étaiement')
    expect(document.body).not.toHaveTextContent(TOKEN)
  })

  it('says the page is seen only after a real gesture, and only once', async () => {
    const requests = server()
    const { user } = open()
    await heading('Plan d’étaiement')
    expect(posts(requests, '/seen')).toHaveLength(0)

    await user.click(screen.getByRole('radio', { name: 'Visé sans observation' }))
    await user.click(screen.getByRole('radio', { name: 'Non conforme' }))

    await waitFor(() => expect(posts(requests, '/seen')).toHaveLength(1))
  })

  it('is answered with the keyboard alone', async () => {
    const requests = server()
    const { user } = open()
    await heading('Plan d’étaiement')

    await user.tab() // the plan
    await user.tab() // the answers
    expect(screen.getByRole('radio', { name: 'Visé sans observation' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('radio', { name: 'Visé avec observations' })).toBeChecked()
    await user.tab()
    await user.keyboard('Reprendre la file 3.')
    await user.keyboard('{Control>}{Enter}{/Control}')

    await waitFor(() =>
      expect(posts(requests, '/opinion')[0]?.body).toEqual({
        statusCode: 'VAO',
        comment: 'Reprendre la file 3.',
      }),
    )
  })

  it('asks for an answer when none is chosen, focuses the answers and sends nothing', async () => {
    const requests = server()
    const { user } = open()
    await heading('Plan d’étaiement')

    await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))

    expect(screen.getByText('Choisissez une réponse.')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Visé sans observation' })).toHaveFocus()
    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription(/Choisissez une réponse./)
    expect(posts(requests, '/opinion')).toHaveLength(0)
  })

  it('refuses a comment over the limit, without cutting what was pasted', async () => {
    const requests = server()
    const { user } = open()
    await heading('Plan d’étaiement')
    await user.click(screen.getByRole('radio', { name: 'Non conforme' }))
    const comment = screen.getByRole('textbox', { name: 'Commentaire' })
    await user.click(comment)
    await user.paste('a'.repeat(5001))

    expect(comment).toHaveValue('a'.repeat(5001))
    expect(screen.getByText('5 001 / 5 000')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))

    expect(screen.getByText('Le commentaire ne doit pas dépasser 5 000 caractères.')).toBeInTheDocument()
    expect(comment).toHaveFocus()
    expect(posts(requests, '/opinion')).toHaveLength(0)
  })

  it('sends one answer however many times the button is pressed, then shows it, recorded, with the focus on it', async () => {
    let answered = false
    const requests = server({
      page: () => json(200, answered ? ANSWERED : PAGE),
      opinion: async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
        answered = true
        return json(200, { recorded: true, revisionSuperseded: false })
      },
    })
    const { user } = open()
    await heading('Plan d’étaiement')
    await user.click(screen.getByRole('radio', { name: 'Visé avec observations' }))
    await user.type(screen.getByRole('textbox', { name: 'Commentaire' }), 'Reprendre la file 3.')
    const send = screen.getByRole('button', { name: 'Envoyer ma réponse' })
    await user.click(send)
    await user.click(screen.getByRole('button', { name: /Envoi en cours|Envoyer ma réponse/ }))

    await screen.findByText('Réponse enregistrée')
    expect(posts(requests, '/opinion')).toHaveLength(1)
    const recorded = screen.getByText('Réponse enregistrée').closest('[data-slot=alert]')
    expect(recorded).toHaveFocus()
    expect(recorded).toHaveAttribute('role', 'status')
    expect(within(recorded as HTMLElement).getByText(/Le 5 décembre 2026 à/)).toBeInTheDocument()
    expect(screen.getByText('Reprendre la file 3.')).toBeInTheDocument()
  })

  it('shows the answer already given on return, and lets it be changed or the change cancelled', async () => {
    server({ page: () => json(200, ANSWERED) })
    const { user } = open()
    await heading('Plan d’étaiement')

    expect(screen.getByText('Réponse enregistrée')).toBeInTheDocument()
    expect(screen.getByText('Visé avec observations')).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Modifier ma réponse' }))
    expect(screen.getByRole('radio', { name: 'Visé avec observations' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Visé avec observations' })).toHaveFocus()
    expect(screen.getByRole('textbox', { name: 'Commentaire' })).toHaveValue('Reprendre la file 3.')

    await user.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.getByRole('button', { name: 'Modifier ma réponse' })).toHaveFocus()
  })

  it('shows the old and the new answer after a change', async () => {
    let changed = false
    server({
      page: () =>
        json(
          200,
          changed
            ? {
                ...ANSWERED,
                myLastOpinion: { ...ANSWERED.myLastOpinion, statusCode: 'NC', statusLabel: 'Non conforme' },
              }
            : ANSWERED,
        ),
      opinion: () => {
        changed = true
        return json(200, { recorded: true, revisionSuperseded: false })
      },
    })
    const { user } = open()
    await heading('Plan d’étaiement')
    await user.click(screen.getByRole('button', { name: 'Modifier ma réponse' }))
    await user.click(screen.getByRole('radio', { name: 'Non conforme' }))
    await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))

    await screen.findByText('Réponse enregistrée')
    expect(screen.getByText('Non conforme').closest('[data-slot=value-change]')).toHaveTextContent(
      'avant : Visé avec observations → maintenant : Non conforme',
    )
  })

  it('says when the answer was entered for the reviewer by the contractor', async () => {
    server({
      page: () =>
        json(200, { ...ANSWERED, myLastOpinion: { ...ANSWERED.myLastOpinion, enteredByOther: true } }),
    })
    open()
    expect(await screen.findByText(/saisie pour vous par l’entreprise/)).toBeInTheDocument()
  })

  it('warns that a newer revision exists, and still takes the answer', async () => {
    server({ page: () => json(200, { ...PAGE, revisionSuperseded: true }) })
    open()
    await heading('Plan d’étaiement')
    expect(screen.getByText('Indice remplacé')).toBeInTheDocument()
    expect(screen.getByText('Un indice plus récent existe')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Envoyer ma réponse' })).toBeInTheDocument()
  })

  it('says a refused link no longer works, without saying why and without a sign-in link', async () => {
    const requests = server({ page: () => json(404, { status: 404, code: 'NOT_FOUND' }) })
    open()
    expect(await heading('Ce lien ne fonctionne plus')).toHaveFocus()
    expect(screen.queryByRole('link', { name: /connexion|connecter/i })).not.toBeInTheDocument()
    expect(requests).toHaveLength(1)
  })

  it('offers a retry when the page could not be read', async () => {
    let fail = true
    server({ page: () => (fail ? json(500, { status: 500, code: 'INTERNAL_ERROR' }) : json(200, PAGE)) })
    const { user } = open()
    await heading('La page n’a pas pu être chargée')

    fail = false
    await user.click(screen.getByRole('button', { name: 'Réessayer' }))
    await heading('Plan d’étaiement')
  })

  it('keeps what was typed when the answer could not leave, and sends it again', async () => {
    let offline = true
    const requests = server({
      opinion: () =>
        offline
          ? Promise.reject(new TypeError('Failed to fetch'))
          : json(200, { recorded: true, revisionSuperseded: false }),
    })
    const { user } = open()
    await heading('Plan d’étaiement')
    await user.click(screen.getByRole('radio', { name: 'Non conforme' }))
    await user.type(screen.getByRole('textbox', { name: 'Commentaire' }), 'Ferraillage à reprendre.')
    await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Votre réponse n’est pas encore partie')
    expect(screen.getByRole('alert')).toHaveTextContent('Ce que vous avez saisi est conservé.')
    expect(screen.getByRole('radio', { name: 'Non conforme' })).toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Commentaire' })).toHaveValue('Ferraillage à reprendre.')

    offline = false
    await user.click(await screen.findByRole('button', { name: 'Envoyer ma réponse' }))
    await waitFor(() => expect(posts(requests, '/opinion')).toHaveLength(2))
  })

  it('says the link no longer works when it is refused while answering', async () => {
    let refused = false
    server({
      page: () => (refused ? json(404, { status: 404, code: 'NOT_FOUND' }) : json(200, PAGE)),
      opinion: () => {
        refused = true
        return json(404, { status: 404, code: 'NOT_FOUND' })
      },
    })
    const { user } = open()
    await heading('Plan d’étaiement')
    await user.click(screen.getByRole('radio', { name: 'Visé sans observation' }))
    await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))
    await heading('Ce lien ne fonctionne plus')
  })

  it.each([
    ['first answer', PAGE],
    ['answer recorded', ANSWERED],
    ['newer revision', { ...PAGE, revisionSuperseded: true }],
  ])(
    'has no automatic accessibility violation: %s',
    async (_, page) => {
      server({ page: () => json(200, page) })
      const { container } = open()
      await heading('Plan d’étaiement')
      expect(await accessibilityViolations(container)).toEqual([])
    },
    AXE_TIMEOUT,
  )

  it(
    'has no automatic accessibility violation with errors shown',
    async () => {
      server()
      const { container, user } = open()
      await heading('Plan d’étaiement')
      await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))
      expect(await accessibilityViolations(container)).toEqual([])
    },
    AXE_TIMEOUT,
  )
})

import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import type { ReviewerPageData } from '@/features/review/reviewerApi'
import { createQueryClient } from '@/lib/query'
import { ReviewPage } from '@/routes/ReviewPage'
import { accessibilityViolations } from '@/test/axe'

/** What a file that is not a PDF does to PDF.js: it throws while drawing, as the real library does. */
const drawing = vi.hoisted(() => ({ throws: false }))

/** PDF.js cannot draw in jsdom: the page drawn is stood in for by a line that says which page it is. */
vi.mock('@/features/review/PdfPages', () => ({
  default: function FakePdfPages({
    pageNumber,
    onLoaded,
  }: {
    pageNumber: number
    onLoaded: (pages: number) => void
  }) {
    if (drawing.throws) throw new Error('InvalidPDFException')
    useEffect(() => onLoaded(3), [onLoaded])
    return <div data-testid="pdf-page">Page dessinée {pageNumber}</div>
  },
}))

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

function pdf(): Response {
  return new Response(new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), {
    status: 200,
    headers: { 'Content-Type': 'application/pdf' },
  })
}

type Answer = (request: Request) => Response | Promise<Response>

/** A fake reviewer API. Each answer can be replaced; every request is kept, with its body. */
function server(answers: { page?: Answer; seen?: Answer; opinion?: Answer; plan?: Answer } = {}) {
  const requests: { method: string; path: string; body?: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request | string) => {
      // The page goes through the API client, which sends a Request; the plan is read with a plain address.
      if (typeof request === 'string') {
        requests.push({ method: 'GET', path: request })
        return answers.plan?.(new Request(`http://localhost${request}`)) ?? pdf()
      }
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

/** A wide screen shows the plan next to the answer; a phone shows a card. */
function screenIs(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: wide,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

const planReads = (requests: ReturnType<typeof server>) =>
  requests.filter((request) => request.path === `/r/${TOKEN}/document`)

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

    await user.tab() // open the plan
    await user.tab() // download the plan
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
  describe('the plan on a phone', () => {
    beforeEach(() => screenIs(false))

    it('shows a card with the format, and reads nothing until the plan is opened', async () => {
      const requests = server()
      open()
      await heading('Plan d’étaiement')

      expect(screen.getByRole('heading', { level: 2, name: 'Plan du document' })).toBeInTheDocument()
      expect(screen.getByText('Format PDF')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Ouvrir le plan' })).toBeInTheDocument()
      const download = screen.getByRole('link', { name: 'Télécharger le plan' })
      expect(download).toHaveAttribute('href', `/r/${TOKEN}/document`)
      expect(download).toHaveAttribute('download')
      expect(planReads(requests)).toHaveLength(0)
    })

    it('opens the plan full screen, turns its pages and zooms, then tells its pages and size on the card', async () => {
      const requests = server()
      const { user } = open()
      await heading('Plan d’étaiement')

      await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
      const viewer = await screen.findByRole('dialog', { name: 'Plan du document' })
      expect(await within(viewer).findByText('Page 1 sur 3')).toBeInTheDocument()
      expect(within(viewer).getByTestId('pdf-page')).toHaveTextContent('Page dessinée 1')
      expect(within(viewer).getByRole('button', { name: 'Page précédente' })).toBeDisabled()

      await user.click(within(viewer).getByRole('button', { name: 'Page suivante' }))
      expect(within(viewer).getByText('Page 2 sur 3')).toBeInTheDocument()
      expect(within(viewer).getByTestId('pdf-page')).toHaveTextContent('Page dessinée 2')
      await user.click(within(viewer).getByRole('button', { name: 'Agrandir' }))
      expect(within(viewer).getByText('Zoom 150 %')).toBeInTheDocument()
      await user.click(within(viewer).getByRole('button', { name: 'Réduire' }))
      expect(within(viewer).getByText('Zoom 100 %')).toBeInTheDocument()

      await user.click(within(viewer).getByRole('button', { name: 'Fermer le plan' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByText(/3 pages · \d+ o/)).toBeInTheDocument()
      expect(planReads(requests)).toHaveLength(1)
    })

    it('turns the pages with Page down and Page up', async () => {
      server()
      const { user } = open()
      await heading('Plan d’étaiement')
      await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
      const viewer = await screen.findByRole('dialog', { name: 'Plan du document' })
      await within(viewer).findByText('Page 1 sur 3')

      within(viewer).getByRole('region', { name: 'Plan du document' }).focus()
      await user.keyboard('{PageDown}{PageDown}{PageDown}')
      expect(within(viewer).getByText('Page 3 sur 3')).toBeInTheDocument()
      await user.keyboard('{PageUp}')
      expect(within(viewer).getByText('Page 2 sur 3')).toBeInTheDocument()
    })

    it('reads the plan once, however many times it is opened', async () => {
      const requests = server()
      const { user } = open()
      await heading('Plan d’étaiement')

      for (let time = 0; time < 2; time += 1) {
        await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
        await screen.findByText('Page 1 sur 3')
        await user.keyboard('{Escape}')
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      }
      expect(planReads(requests)).toHaveLength(1)
    })

    it('says the page is seen when the plan is opened', async () => {
      const requests = server()
      const { user } = open()
      await heading('Plan d’étaiement')
      await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
      await waitFor(() => expect(posts(requests, '/seen')).toHaveLength(1))
    })

    it('closes the viewer with "Répondre" and puts the focus on the answer', async () => {
      server()
      const { user } = open()
      await heading('Plan d’étaiement')
      await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
      const viewer = await screen.findByRole('dialog', { name: 'Plan du document' })

      await user.click(within(viewer).getByRole('button', { name: 'Répondre' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(screen.getByRole('heading', { level: 2, name: 'Votre réponse' })).toHaveFocus()
    })

    it('gives the focus back to the button that opened the viewer when it is closed', async () => {
      server()
      const { user } = open()
      await heading('Plan d’étaiement')
      const opener = screen.getByRole('button', { name: 'Ouvrir le plan' })
      await user.click(opener)
      await screen.findByRole('dialog', { name: 'Plan du document' })
      await user.keyboard('{Escape}')
      await waitFor(() => expect(opener).toHaveFocus())
    })

    it('offers the download and the device viewer when the plan cannot be read, and still takes the answer', async () => {
      const requests = server({ plan: () => json(500, { status: 500 }) })
      const { user } = open()
      await heading('Plan d’étaiement')
      await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
      const viewer = await screen.findByRole('dialog', { name: 'Plan du document' })

      expect(await within(viewer).findByText(/Le plan ne peut pas s’afficher ici/)).toBeInTheDocument()
      expect(within(viewer).getByRole('link', { name: 'Télécharger le plan' })).toHaveAttribute('download')
      const device = within(viewer).getByRole('link', {
        name: 'Ouvrir dans la visionneuse de l’appareil, nouvel onglet',
      })
      expect(device).toHaveAttribute('target', '_blank')
      expect(within(viewer).getByRole('button', { name: 'Répondre' })).toBeInTheDocument()

      await user.click(within(viewer).getByRole('button', { name: 'Répondre' }))
      await user.click(await screen.findByRole('radio', { name: 'Visé sans observation' }))
      await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))
      await waitFor(() => expect(posts(requests, '/opinion')).toHaveLength(1))
    })

    it(
      'has no automatic accessibility violation with the card, then with the viewer open',
      async () => {
        server()
        const { user } = open()
        await heading('Plan d’étaiement')
        expect(await accessibilityViolations(document.body)).toEqual([])

        await user.click(screen.getByRole('button', { name: 'Ouvrir le plan' }))
        await screen.findByText('Page 1 sur 3')
        expect(await accessibilityViolations(document.body)).toEqual([])
      },
      AXE_TIMEOUT * 2,
    )
  })

  describe('the plan on a wide screen', () => {
    beforeEach(() => screenIs(true))

    it('shows the plan next to the answer at once, with no card', async () => {
      const requests = server()
      open()
      await heading('Plan d’étaiement')

      expect(await screen.findByText('Page 1 sur 3')).toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'Plan du document' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Ouvrir le plan' })).not.toBeInTheDocument()
      expect(screen.getByRole('radiogroup', { name: 'Votre réponse' })).toBeInTheDocument()
      expect(planReads(requests)).toHaveLength(1)
    })

    it('does not read the plan again after an answer', async () => {
      const requests = server()
      const { user } = open()
      await heading('Plan d’étaiement')
      await screen.findByText('Page 1 sur 3')

      await user.click(screen.getByRole('radio', { name: 'Visé sans observation' }))
      await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))
      await screen.findByText('Réponse enregistrée')

      expect(planReads(requests)).toHaveLength(1)
    })

    describe('when PDF.js throws while drawing', () => {
      let reported: ReturnType<typeof vi.spyOn>
      beforeEach(() => {
        drawing.throws = true
        // React reports the error it hands to the boundary; the test checks what the reviewer sees instead.
        reported = vi.spyOn(console, 'error').mockImplementation(() => {})
      })
      afterEach(() => {
        drawing.throws = false
        reported.mockRestore()
      })

      it('costs the plan only: the download is offered and the answer is still taken', async () => {
        const requests = server()
        const { user } = open()
        await heading('Plan d’étaiement')
        expect(await screen.findByText(/Le plan ne peut pas s’afficher ici/)).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Télécharger le plan' })).toHaveAttribute('download')
        await user.click(screen.getByRole('radio', { name: 'Visé sans observation' }))
        await user.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }))
        await waitFor(() => expect(posts(requests, '/opinion')).toHaveLength(1))
      })
    })

    it('offers the download inside the viewer, next to the pages and the zoom', async () => {
      server()
      open()
      await heading('Plan d’étaiement')
      await screen.findByText('Page 1 sur 3')
      expect(screen.getByRole('link', { name: 'Télécharger le plan' })).toHaveAttribute('download')
    })

    it('says the plan cannot be shown, and still takes the answer', async () => {
      server({ plan: () => json(500, { status: 500 }) })
      open()
      await heading('Plan d’étaiement')
      expect(await screen.findByText(/Le plan ne peut pas s’afficher ici/)).toBeInTheDocument()
      expect(screen.getByRole('radiogroup', { name: 'Votre réponse' })).toBeInTheDocument()
    })

    it(
      'has no automatic accessibility violation with the plan shown',
      async () => {
        server()
        const { container } = open()
        await heading('Plan d’étaiement')
        await screen.findByText('Page 1 sur 3')
        expect(await accessibilityViolations(container)).toEqual([])
      },
      AXE_TIMEOUT,
    )
  })
})

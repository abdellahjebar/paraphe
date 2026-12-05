import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CSRF_COOKIE } from '@/lib/api/client'
import { createQueryClient } from '@/lib/query'
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm'
import { SESSION_KEY } from '@/features/auth/session'
import { accessibilityViolations } from '@/test/axe'

const CHANGED = {
  id: '5f0f5b7e-1c6e-4f0f-8f3e-0a6f2d7e9c11',
  email: 'khawla@exemple.test',
  displayName: 'Khawla',
  mustChangePassword: false,
  sessionIdleTimeoutSeconds: 3600,
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function server(answer: () => Promise<Response> | Response) {
  const requests: Request[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      if (request.method === 'GET') {
        document.cookie = `${CSRF_COOKIE}=token; path=/`
        return json(401, { status: 401, code: 'AUTHENTICATION_REQUIRED' })
      }
      requests.push(request)
      return answer()
    }),
  )
  return { requests }
}

function setup() {
  const client = createQueryClient()
  const onChanged = vi.fn()
  const view = render(
    <QueryClientProvider client={client}>
      <ChangePasswordForm email={CHANGED.email} onChanged={onChanged} />
    </QueryClientProvider>,
  )
  return { client, onChanged, ...view, user: userEvent.setup() }
}

async function fill(user: ReturnType<typeof userEvent.setup>, current: string, next: string) {
  await user.type(screen.getByLabelText('Mot de passe provisoire'), current)
  await user.type(screen.getByLabelText('Nouveau mot de passe'), next)
}

describe('ChangePasswordForm', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('starts on the first field and tells password managers which is which', () => {
    server(() => json(200, CHANGED))
    setup()

    expect(screen.getByLabelText('Mot de passe provisoire')).toHaveFocus()
    expect(screen.getByLabelText('Mot de passe provisoire')).toHaveAttribute(
      'autocomplete',
      'current-password',
    )
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAttribute('autocomplete', 'new-password')
  })

  it('states the rule once, in plain words, and ties it to the field', () => {
    server(() => json(200, CHANGED))
    setup()

    const field = screen.getByLabelText('Nouveau mot de passe')
    expect(field).toHaveAccessibleDescription(/Au moins 15\scaractères/)
    expect(field).toHaveAccessibleDescription(/Les mots de passe trop courants sont refusés/)
  })

  it('has no automatic accessibility violation', async () => {
    server(() => json(200, CHANGED))
    const { container } = setup()
    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('says at each field what is missing, focuses the first one and sends nothing', async () => {
    const { requests } = server(() => json(200, CHANGED))
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    const temporary = screen.getByLabelText('Mot de passe provisoire')
    expect(temporary).toHaveFocus()
    expect(temporary).toBeInvalid()
    expect(temporary).toHaveAccessibleDescription(/Erreur\s*:\s*Saisissez votre mot de passe provisoire\./)
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAccessibleDescription(
      /Erreur\s*:\s*Saisissez votre nouveau mot de passe\./,
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(requests).toHaveLength(0)
  })

  it('shows a too short password at the field, with the length the server asked for, and focuses it', async () => {
    server(() => json(422, { status: 422, code: 'WEAK_PASSWORD', reason: 'TOO_SHORT', limit: 15 }))
    const { user } = setup()
    await fill(user, 'provisoire-12345', 'trop court')

    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    const field = screen.getByLabelText('Nouveau mot de passe')
    await waitFor(() => expect(field).toHaveFocus())
    expect(field).toBeInvalid()
    expect(field).toHaveAccessibleDescription(
      /^Erreur\s*:\s*Le mot de passe doit comporter au moins 15 caractères\..*Une phrase/,
    )
    // nothing typed is lost
    expect(field).toHaveValue('trop court')
  })

  it('tells a common password apart from a short one', async () => {
    server(() => json(422, { status: 422, code: 'WEAK_PASSWORD', reason: 'COMMON' }))
    const { user } = setup()
    await fill(user, 'provisoire-12345', 'motdepassemotdepasse')

    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    await waitFor(() =>
      expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAccessibleDescription(
        /Ce mot de passe est trop courant\./,
      ),
    )
  })

  it('points at the temporary password when that is the wrong one', async () => {
    server(() => json(400, { status: 400, code: 'INVALID_CURRENT_PASSWORD' }))
    const { user } = setup()
    await fill(user, 'pas le bon', 'une nouvelle phrase de passe')

    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    const temporary = screen.getByLabelText('Mot de passe provisoire')
    await waitFor(() => expect(temporary).toHaveFocus())
    expect(temporary).toHaveAccessibleDescription(/Le mot de passe actuel est incorrect\./)
    expect(temporary).toBeInvalid()
    expect(screen.getByLabelText('Nouveau mot de passe')).not.toBeInvalid()
  })

  it('takes the message away as soon as the field is typed in again', async () => {
    server(() => json(200, CHANGED))
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    await user.type(screen.getByLabelText('Mot de passe provisoire'), 'p')

    expect(screen.getByLabelText('Mot de passe provisoire')).not.toBeInvalid()
    expect(screen.getByLabelText('Nouveau mot de passe')).toBeInvalid()
  })

  it('shows any other failure in one line above the button', async () => {
    server(() => json(500, { status: 500, code: 'INTERNAL_ERROR', correlationId: 'abc' }))
    const { user } = setup()
    await fill(user, 'provisoire-12345', 'une nouvelle phrase de passe')

    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Un problème est survenu de notre côté.')
    expect(screen.getByLabelText('Nouveau mot de passe')).not.toBeInvalid()
  })

  it('makes the account the session, without the obligation, and hands it over', async () => {
    const { requests } = server(() => json(200, CHANGED))
    const { user, client, onChanged } = setup()
    await fill(user, 'provisoire-12345', 'une nouvelle phrase de passe')

    await user.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))

    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(CHANGED))
    expect(client.getQueryData(SESSION_KEY)).toEqual(CHANGED)
    expect(await requests[0]?.json()).toEqual({
      currentPassword: 'provisoire-12345',
      newPassword: 'une nouvelle phrase de passe',
    })
  })

  it('shows and hides each password on its own', async () => {
    server(() => json(200, CHANGED))
    const { user } = setup()
    const [first] = screen.getAllByRole('button', { name: 'Afficher le mot de passe' })

    await user.click(first as HTMLElement)

    expect(screen.getByLabelText('Mot de passe provisoire')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAttribute('type', 'password')
  })

  it('shows the length against the minimum, counting characters as the server does', async () => {
    server(() => json(200, CHANGED))
    const { user } = setup()
    const counter = screen.getByTestId('password-length')
    expect(counter).toHaveTextContent(/^0\s\/\s15$/)

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'douze lettre')
    expect(counter).toHaveTextContent(/^12\s\/\s15$/)

    await user.type(screen.getByLabelText('Nouveau mot de passe'), '😀')
    expect(counter).toHaveTextContent(/^13\s\/\s15$/)

    await user.type(screen.getByLabelText('Nouveau mot de passe'), ' et plus')
    expect(counter).toHaveTextContent(/^21\scaractères$/)
  })

  it('lists the rules and ticks them off while the person types', async () => {
    server(() => json(200, CHANGED))
    const { user } = setup()
    const rules = screen.getByRole('list', { name: 'Règles du mot de passe' })
    const items = within(rules).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items.every((item) => !item.hasAttribute('data-met'))).toBe(true)

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'abcde')
    expect(items.map((item) => item.hasAttribute('data-met'))).toEqual([false, true, true])

    await user.type(screen.getByLabelText('Nouveau mot de passe'), ' paraphe ok')
    expect(items.map((item) => item.hasAttribute('data-met'))).toEqual([true, true, false])
    expect(items[2]).toHaveTextContent(/pas encore respectée$/)
  })

  it('refuses the name of the address in the password, as the server does', async () => {
    server(() => json(200, CHANGED))
    const { user } = setup()
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Mon jardin de Khawla')

    const name = screen.getAllByRole('listitem')[2]
    expect(name).not.toHaveAttribute('data-met')
  })

  it('says how many rules are met when that changes, not at every key', async () => {
    server(() => json(200, CHANGED))
    const { user } = setup()
    const status = screen.getByText('', { selector: '[aria-live="polite"]' })
    expect(status).toBeEmptyDOMElement()

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'abcde')
    expect(status).toHaveTextContent(/^2\srègles sur 3 respectées\.$/)

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'fghijklmnop')
    expect(status).toHaveTextContent(/^3\srègles sur 3 respectées\.$/)
  })

  it('tells the person this is the last step before the application', () => {
    server(() => json(200, CHANGED))
    setup()

    expect(screen.getByText('Dernière étape')).toBeInTheDocument()
  })
})

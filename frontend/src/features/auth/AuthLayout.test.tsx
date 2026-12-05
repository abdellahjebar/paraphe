import { render, screen } from '@testing-library/react'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { accessibilityViolations } from '@/test/axe'

describe('AuthLayout', () => {
  it('puts the form in the main region, under the logo named "Paraphe"', () => {
    render(
      <AuthLayout step="signIn">
        <h1>Connexion</h1>
      </AuthLayout>,
    )

    const main = screen.getByRole('main')
    expect(main).toContainElement(screen.getByRole('heading', { name: 'Connexion' }))
    expect(main).toContainElement(screen.getByRole('img', { name: 'Paraphe' }))
  })

  it('hides the brand panel from screen readers: it carries nothing needed to sign in', () => {
    const { container } = render(
      <AuthLayout step="signIn">
        <h1>Connexion</h1>
      </AuthLayout>,
    )

    const panel = container.querySelector('.blueprint-grid')
    expect(panel).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByText('Chaque plan, chaque visa, au même endroit.')).toBeInTheDocument()
    expect(screen.queryByRole('paragraph', { name: /Chaque plan/ })).not.toBeInTheDocument()
  })

  it('has no automatic accessibility violation', async () => {
    const { container } = render(
      <AuthLayout step="signIn">
        <h1>Connexion</h1>
      </AuthLayout>,
    )
    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('stamps the drawing "Visé" beside the sign-in, "Dernière étape" beside the password choice', () => {
    const { rerender } = render(
      <AuthLayout step="signIn">
        <h1>Connexion</h1>
      </AuthLayout>,
    )
    expect(screen.getByText('Visé', { selector: '.blueprint-stamp' })).toBeInTheDocument()

    rerender(
      <AuthLayout step="password">
        <h1>Choisissez votre mot de passe</h1>
      </AuthLayout>,
    )
    expect(screen.getByText('Dernière étape', { selector: '.blueprint-stamp' })).toBeInTheDocument()
  })

  it('draws every line of the sheet with the same keyframe, each line one unit long', () => {
    const { container } = render(
      <AuthLayout step="signIn">
        <h1>Connexion</h1>
      </AuthLayout>,
    )
    const lines = container.querySelectorAll('.blueprint-draw')
    expect(lines.length).toBeGreaterThan(10)
    lines.forEach((line) => expect(line).toHaveAttribute('pathLength', '1'))
  })
})

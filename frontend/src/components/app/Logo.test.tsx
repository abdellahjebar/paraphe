import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Logo } from '@/components/app/Logo'

describe('Logo', () => {
  it.each(['full', 'mark'] as const)('is an image named "Paraphe" (%s)', (variant) => {
    render(<Logo variant={variant} />)
    expect(screen.getByRole('img', { name: 'Paraphe' })).toBeInTheDocument()
  })

  it('is hidden from assistive technology when a text next to it already names it', () => {
    const { container } = render(<Logo decorative />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('takes its colours from the theme, so it follows the light and dark themes', () => {
    const { container } = render(<Logo />)
    const fills = [...container.querySelectorAll('[fill]')].map((element) => element.getAttribute('fill'))
    expect(new Set(fills)).toEqual(new Set(['var(--brand)', 'var(--brand-foreground)', 'currentColor']))
  })

  it('draws the favicon with the same blue as the theme', () => {
    const favicon = readFileSync(resolve(process.cwd(), 'src/assets/brand/favicon.svg'), 'utf8')
    const overrides = readFileSync(resolve(process.cwd(), 'src/styles/theme-overrides.css'), 'utf8')
    expect(favicon).toContain('#3A56F8')
    expect(overrides).toMatch(/#3A56F8\)[^\n]*\n[\s\S]*--brand: oklch\(0\.541 0\.241 268\.724\)/)
  })
})

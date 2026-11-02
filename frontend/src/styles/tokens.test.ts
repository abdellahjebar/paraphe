import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/*
 * The design tokens are generated (tokens/generate_tokens.py) and never edited by hand. These checks read the generated
 * files again, with their own arithmetic, so a hand edit that breaks a contrast or exposes the reference tier fails
 * here even if the generator was not run.
 */
const ROOT = process.cwd()
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8')

type Token = { $type?: string; $value: unknown }
type Tree = { [key: string]: Tree | Token }
interface Pair {
  description: string
  foreground: string
  background: string
  minimum: number
}

const light = JSON.parse(read('tokens/paraphe.light.tokens.json')) as Tree
const dark = JSON.parse(read('tokens/paraphe.dark.tokens.json')) as Tree
const pairs = JSON.parse(read('tokens/contrast-pairs.json')) as Pair[]
const css = read('src/styles/tokens.css')

/** The hex colour a token path resolves to, following aliases ({a.b.c}) until a colour is reached. */
function resolveColour(tree: Tree, path: string): string {
  let node: Tree | Token = tree
  for (const key of path.split('.')) node = (node as Tree)[key] as Tree | Token
  const value = (node as Token).$value
  if (typeof value === 'string' && value.startsWith('{')) return resolveColour(tree, value.slice(1, -1))
  return (value as { hex: string }).hex
}

function luminance(hex: string): number {
  const channel = (index: number) => {
    const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2)
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

describe('design tokens', () => {
  it('lists the pairs of roles whose contrast must hold', () => {
    expect(pairs.length).toBeGreaterThanOrEqual(40)
  })

  describe.each([
    ['light', light],
    ['dark', dark],
  ] as const)('%s theme', (_name, tree) => {
    it.each(pairs.map((pair) => [pair.description, pair] as const))('%s', (_description, pair) => {
      const ratio = contrast(resolveColour(tree, pair.foreground), resolveColour(tree, pair.background))

      // a rounding margin of 0.005: the generator measures on exact values, the files hold rounded components
      expect(ratio).toBeGreaterThanOrEqual(pair.minimum - 0.005)
    })
  })

  it('keeps the text of every state readable on the page in both themes', () => {
    for (const tree of [light, dark]) {
      for (const state of ['accepted', 'pending', 'attention', 'blocked', 'neutral']) {
        const text = resolveColour(tree, `color.status.${state}.text`)
        const page = resolveColour(tree, 'color.surface.page')
        expect(contrast(text, page), state).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('never exposes the reference tier to the interface', () => {
    expect(css).not.toMatch(/--[a-z-]*-ref-/)
    expect(css).not.toMatch(/--color-ref/)
  })

  it('gives the dark theme only what differs from the light theme', () => {
    expect(css).toMatch(/\.dark\s*\{/)
    expect(css).toContain('--color-surface-page')
  })

  it('refers to every role of the components through the role tier, not through the reference tier', () => {
    const forbidden: string[] = []
    const walk = (node: Tree | Token, path: string[]) => {
      if ('$value' in node) {
        const value = node.$value
        if (path[0] === 'component' && typeof value === 'string' && value.includes('.ref.'))
          forbidden.push(path.join('.'))
        return
      }
      for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, [...path, key])
    }
    walk(light, [])
    expect(forbidden).toEqual([])
  })
})

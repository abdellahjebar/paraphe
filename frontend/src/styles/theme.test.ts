import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/*
 * The colour theme (theme.css) and what the interface changes in it (theme-overrides.css). These checks read the CSS
 * itself, with their own arithmetic: a colour changed by hand that breaks a contrast fails here.
 */
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

const themeCss = read('src/styles/theme.css')
const overridesCss = read('src/styles/theme-overrides.css')
const published = read('third-party/shadcnpreset-blue-on-mist/theme.css.txt')

type Rgba = { r: number; g: number; b: number; a: number }

/** The `--name: value` declarations of one block (`:root` or `.dark`) of a stylesheet. */
function block(css: string, selector: ':root' | '.dark'): Map<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) return new Map()
  const body = css.slice(start, css.indexOf('}', start))
  const variables = new Map<string, string>()
  for (const [, name, value] of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    if (name !== undefined && value !== undefined) variables.set(name, value.trim())
  }
  return variables
}

/*
 * The variables of a theme, in the order the browser applies them. :root and .dark have the same specificity, so the
 * source order decides: theme.css (:root, then .dark), then theme-overrides.css (:root, then .dark). In the light theme
 * the .dark blocks do not apply.
 */
function variables(mode: 'light' | 'dark'): Map<string, string> {
  const blocks = (css: string) =>
    mode === 'dark' ? [block(css, ':root'), block(css, '.dark')] : [block(css, ':root')]
  const layers = [...blocks(themeCss), ...blocks(overridesCss)]
  return new Map(layers.flatMap((layer) => [...layer]))
}

/** oklch(L C H [/ A]) to sRGB, gamma-encoded channels between 0 and 1 (CSS Color 4). */
function parse(value: string): Rgba {
  const match = /^oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%?))?\)$/.exec(value)
  if (!match) throw new Error(`not an oklch() colour: ${value}`)
  const [lightness, chroma, hue] = [Number(match[1]), Number(match[2]), (Number(match[3]) * Math.PI) / 180]
  const alpha = match[4] === undefined ? 1 : Number(match[4]) / (match[5] ? 100 : 1)
  const a = chroma * Math.cos(hue)
  const b = chroma * Math.sin(hue)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const encode = (linear: number) => {
    const c = Math.min(1, Math.max(0, linear))
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
  }
  return {
    r: encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    a: alpha,
  }
}

/** A translucent colour painted over an opaque one, as the browser does (in gamma-encoded sRGB). */
function over(top: Rgba, below: Rgba): Rgba {
  const mix = (x: number, y: number) => top.a * x + (1 - top.a) * y
  return { r: mix(top.r, below.r), g: mix(top.g, below.g), b: mix(top.b, below.b), a: 1 }
}

function luminance({ r, g, b }: Rgba): number {
  const decode = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(b)
}

/** The WCAG 2 contrast ratio of a foreground variable on a background variable. */
function contrast(theme: Map<string, string>, foreground: string, background: string): number {
  const colour = (name: string) => {
    const value = theme.get(name)
    if (value === undefined) throw new Error(`--${name} is not defined`)
    return parse(value)
  }
  const behind = colour(background)
  const front = over(colour(foreground), behind)
  const [one, two] = [luminance(front), luminance(behind)]
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
}

const TEXT = 4.5 // WCAG 1.4.3
const NON_TEXT = 3 // WCAG 1.4.11: edges of controls, focus indicators

const PAIRS: ReadonlyArray<readonly [string, string, number, string]> = [
  ['foreground', 'background', TEXT, 'text on the page'],
  ['card-foreground', 'card', TEXT, 'text on a card'],
  ['popover-foreground', 'popover', TEXT, 'text in a menu or dialog'],
  ['muted-foreground', 'background', TEXT, 'secondary text on the page'],
  ['muted-foreground', 'card', TEXT, 'secondary text on a card'],
  ['muted-foreground', 'muted', TEXT, 'secondary text on a muted background'],
  ['primary-foreground', 'primary', TEXT, 'text of the main button'],
  ['primary', 'background', NON_TEXT, 'the main button against the page'],
  ['secondary-foreground', 'secondary', TEXT, 'text of a secondary button'],
  ['accent-foreground', 'accent', TEXT, 'text of a hovered item'],
  ['destructive', 'background', TEXT, 'an error message on the page'],
  ['destructive', 'card', TEXT, 'an error message on a card'],
  ['input', 'background', NON_TEXT, 'the edge of a field on the page'],
  ['input', 'card', NON_TEXT, 'the edge of a field on a card'],
  ['ring', 'background', NON_TEXT, 'the focus indicator on the page'],
  ['ring', 'card', NON_TEXT, 'the focus indicator on a card'],
  ['brand-foreground', 'brand', NON_TEXT, 'the white of the logo on its blue'],
  ['brand', 'background', NON_TEXT, 'the blue square of the logo against the page'],
  ...(['success', 'warning', 'danger', 'info'] as const).flatMap(
    (state) =>
      [
        [state, `${state}-muted`, TEXT, `${state}: text on its own background`],
        [state, 'background', TEXT, `${state}: text on the page`],
        [state, 'card', TEXT, `${state}: text on a card`],
      ] as const,
  ),
]

describe('colour theme', () => {
  it('keeps the published theme unchanged in theme.css', () => {
    for (const selector of [':root', '.dark'] as const) {
      expect(block(themeCss, selector)).toEqual(block(published, selector))
    }
  })

  describe.each(['light', 'dark'] as const)('%s', (mode) => {
    const theme = variables(mode)

    it.each(PAIRS)('%s on %s reaches %s:1 (%s)', (foreground, background, minimum) => {
      expect(contrast(theme, foreground, background)).toBeGreaterThanOrEqual(minimum)
    })
  })
})

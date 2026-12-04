// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * The generated components are English. Every text they show or announce must come from texts.fr.ts instead
 * (docs/frontend/components.md, adoption grid: "no text written in a component").
 *
 * This looks for the two places such text hides: a label written as a plain string, and screen-reader-only text
 * written as a plain word.
 */
const DIRECTORY = fileURLToPath(new URL('.', import.meta.url))
const FILES = readdirSync(DIRECTORY).filter((name) => name.endsWith('.tsx'))

const PLAIN_TEXT = [
  { what: 'aria-label with a plain string', pattern: /aria-label="[^"{]+"/ },
  { what: 'screen-reader text written as a plain word', pattern: /className="sr-only">[A-Za-z]/ },
  { what: 'title with a plain string', pattern: /\btitle="[A-Za-z][^"]*"/ },
  { what: 'a dialog or panel title written as a plain word', pattern: /(Title|Description)>[A-Za-z]/ },
  {
    what: 'a default title or description written as a plain string',
    pattern: /\b(title|description) = ['"][A-Za-z]/,
  },
]

describe('generated components', () => {
  it('has components to check', () => {
    expect(FILES.length).toBeGreaterThan(10)
  })

  it.each(FILES)('%s writes no text of its own', (file) => {
    const source = readFileSync(`${DIRECTORY}${file}`, 'utf8')
    for (const { what, pattern } of PLAIN_TEXT) {
      expect(source, `${file}: ${what} (use texts.fr.ts)`).not.toMatch(pattern)
    }
  })
})

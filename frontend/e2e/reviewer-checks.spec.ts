import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { seedReview } from '../scripts/seed-review.mjs'

/*
 * The reviewer's page checked with every way of using it (issue #57): keyboard alone, every width, both themes,
 * magnified text, reduced motion, and what a screen reader is given. The data is the made-up site of the other
 * reviewer tests (scripts/seed-review.mjs).
 *
 * What is not covered here: listening to a real screen reader (VoiceOver, TalkBack) and a real person's test. The
 * accessibility tree is read instead, which is what a screen reader reads from.
 */
const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@exemple.test',
  password: process.env.E2E_ADMIN_PASSWORD ?? '',
}
const THEME_KEY = 'paraphe-theme'
const THEMES = ['light', 'dark'] as const
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const WIDTHS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
] as const

const pathOf = (url: string) => new URL(url).pathname

async function seed(baseURL: string | undefined, supersede = false) {
  expect(ADMIN.password, 'E2E_ADMIN_PASSWORD must be set').not.toBe('')
  return seedReview({ baseUrl: baseURL ?? 'http://localhost:5173', ...ADMIN, supersede })
}

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  return results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.help}\n` +
      violation.nodes.map((node) => `    ${node.target.join(' ')}`).join('\n'),
  )
}

/** What the keyboard is on, as a person would name it: its accessible name, or its role. */
async function focusedName(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement
    if (!element || element === document.body) return ''
    return (
      element.getAttribute('aria-label') ||
      (element as HTMLInputElement).labels?.[0]?.textContent ||
      element.textContent ||
      element.tagName
    )
      .trim()
      .replace(/\s+/g, ' ')
  })
}

/** Presses Tab until the keyboard is on the named control; a trap or a missing stop fails instead of looping. */
async function tabTo(page: Page, name: RegExp, limit = 30) {
  for (let step = 0; step < limit; step += 1) {
    await page.keyboard.press('Tab')
    if (name.test(await focusedName(page))) return
  }
  throw new Error(`The keyboard never reached ${name} in ${limit} presses of Tab`)
}

/** The focus must be drawn: a ring or an outline wider than nothing. */
async function focusIsVisible(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null
    if (!element) return false
    const style = getComputedStyle(element)
    const ring = style.boxShadow !== 'none' && style.boxShadow !== ''
    const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
    return ring || outline
  })
}

async function noSideways(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

for (const theme of THEMES) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
        THEME_KEY,
        theme,
      ] as const)
    })

    for (const { name, width, height } of WIDTHS) {
      test.describe(`${name}, ${width} px`, () => {
        test.use({ viewport: { width, height } })

        test('first answer, recorded answer and a replaced revision have no violation', async ({
          page,
          baseURL,
        }) => {
          const { revisions } = await seed(baseURL)
          await page.goto(pathOf(revisions[0]!.links[0]!.url))
          await expect(page.getByRole('heading', { level: 1, name: 'Plan d’étaiement' })).toBeVisible()
          if (width >= 1024) await expect(page.getByText('Page 1 sur 3')).toBeVisible({ timeout: 15_000 })
          expect(await scan(page)).toEqual([])

          await page.getByText('Visé avec observations', { exact: true }).click()
          await page.getByRole('textbox', { name: 'Commentaire' }).fill('Reprendre l’étaiement file 3.')
          await page.getByRole('button', { name: 'Envoyer ma réponse' }).click()
          await expect(page.getByText('Réponse enregistrée')).toBeVisible()
          expect(await scan(page)).toEqual([])

          const replaced = await seed(baseURL, true)
          await page.goto(pathOf(replaced.revisions[0]!.links[0]!.url))
          await expect(page.getByText('Un indice plus récent existe')).toBeVisible()
          expect(await scan(page)).toEqual([])
        })

        test('an unusable link and a page that cannot load have no violation', async ({ page }) => {
          await page.goto('/relecture/un-jeton-de-test')
          await expect(
            page.getByRole('heading', { level: 1, name: 'Ce lien ne fonctionne plus' }),
          ).toBeVisible()
          expect(await scan(page)).toEqual([])

          // The server answers, but with a failure that is not a refused link.
          await page.route('**/r/*', (route) =>
            route.request().url().endsWith('/document') ? route.continue() : route.fulfill({ status: 503 }),
          )
          await page.goto('/relecture/un-autre-jeton')
          await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible()
          expect(await scan(page)).toEqual([])
        })

        if (width < 1024) {
          test('the plan card, the open viewer and a plan that cannot be read have no violation', async ({
            page,
            baseURL,
          }) => {
            const { revisions } = await seed(baseURL)
            await page.goto(pathOf(revisions[0]!.links[0]!.url))
            await expect(page.getByText('Format PDF')).toBeVisible()
            expect(await scan(page)).toEqual([])

            await page.getByRole('button', { name: 'Ouvrir le plan' }).click()
            const viewer = page.getByRole('dialog', { name: 'Plan du document' })
            await expect(viewer.getByText('Page 1 sur 3')).toBeVisible({ timeout: 15_000 })
            await expect(viewer.locator('canvas')).toBeVisible()
            expect(await scan(page)).toEqual([])
          })

          test('a plan that is not a PDF says so, keeps the download and still takes the answer', async ({
            page,
            baseURL,
          }) => {
            const { revisions } = await seed(baseURL)
            await page.route('**/document', (route) =>
              route.fulfill({ status: 200, contentType: 'application/pdf', body: 'ceci n’est pas un plan' }),
            )
            await page.goto(pathOf(revisions[0]!.links[0]!.url))
            await page.getByRole('button', { name: 'Ouvrir le plan' }).click()
            const viewer = page.getByRole('dialog', { name: 'Plan du document' })
            // PDF.js reads the file first: the message comes with its own wait.
            await expect(viewer.getByText(/ne peut pas s’afficher ici/)).toBeVisible({ timeout: 15_000 })
            await expect(viewer.getByRole('link', { name: 'Télécharger le plan' })).toBeVisible()
            expect(await scan(page)).toEqual([])

            await viewer.getByRole('button', { name: 'Répondre', exact: true }).click()
            await page.getByText('Visé sans observation', { exact: true }).click()
            await page.getByRole('button', { name: 'Envoyer ma réponse' }).click()
            await expect(page.getByText('Réponse enregistrée')).toBeVisible()
          })
        } else {
          test('the plan beside the answer has no violation, and can be downloaded', async ({
            page,
            baseURL,
          }) => {
            const { revisions } = await seed(baseURL)
            await page.goto(pathOf(revisions[0]!.links[0]!.url))
            await expect(page.getByText('Page 1 sur 3')).toBeVisible({ timeout: 15_000 })
            await expect(page.locator('canvas')).toBeVisible()
            await expect(page.getByRole('link', { name: 'Télécharger le plan' })).toBeVisible()
            expect(await scan(page)).toEqual([])
          })
        }
      })
    }
  })
}

test.describe('keyboard alone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('reads the plan, answers and gets the confirmation, never trapped and always seeing the focus', async ({
    page,
    baseURL,
  }) => {
    const { revisions } = await seed(baseURL)
    await page.goto(pathOf(revisions[0]!.links[0]!.url))
    await expect(page.getByText('Format PDF')).toBeVisible()

    await tabTo(page, /^Ouvrir le plan$/)
    expect(await focusIsVisible(page)).toBe(true)
    await page.keyboard.press('Enter')

    const viewer = page.getByRole('dialog', { name: 'Plan du document' })
    await expect(viewer.getByText('Page 1 sur 3')).toBeVisible({ timeout: 15_000 })

    // The dialog keeps the keyboard inside: a full turn comes back to where it started.
    const seen = new Set<string>()
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press('Tab')
      expect(await viewer.evaluate((node) => node.contains(document.activeElement))).toBe(true)
      expect(await focusIsVisible(page)).toBe(true)
      seen.add(await focusedName(page))
    }
    expect([...seen]).toEqual(
      expect.arrayContaining(['Fermer le plan', 'Page suivante', 'Agrandir', 'Répondre']),
    )

    // PageDown turns the page from the plan itself.
    await viewer.getByRole('region', { name: 'Plan du document' }).focus()
    await page.keyboard.press('PageDown')
    await expect(viewer.getByText('Page 2 sur 3')).toBeVisible()
    await page.keyboard.press('PageUp')
    await expect(viewer.getByText('Page 1 sur 3')).toBeVisible()

    // Escape closes and gives the keyboard back to the button that opened it.
    await page.keyboard.press('Escape')
    await expect(viewer).toBeHidden()
    await expect(page.getByRole('button', { name: 'Ouvrir le plan' })).toBeFocused()

    // Then the answer: the radios by arrows, the comment, Ctrl+Enter sends.
    await tabTo(page, /Visé/)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    const chosen = page.getByRole('radio', { checked: true })
    await expect(chosen).toBeFocused()
    await tabTo(page, /Commentaire/)
    await page.keyboard.type('Reprendre l’étaiement file 3.')
    await page.keyboard.press('Control+Enter')
    await expect(page.getByRole('status').filter({ hasText: 'Réponse enregistrée' })).toBeFocused()
    expect(await focusIsVisible(page)).toBe(true)
  })
})

test.describe('magnified text and narrow screens', () => {
  test('there is no sideways scroll at 400 % (320 px) or 200 % (640 px), in portrait and landscape', async ({
    page,
    baseURL,
  }) => {
    const { revisions } = await seed(baseURL)
    const path = pathOf(revisions[0]!.links[0]!.url)
    for (const size of [
      { width: 320, height: 640 },
      { width: 640, height: 480 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(size)
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1, name: 'Plan d’étaiement' })).toBeVisible()
      expect(await noSideways(page), `${size.width} px wide`).toBeLessThanOrEqual(0)
      expect(await scan(page)).toEqual([])
    }
  })

  test('the open viewer leaves room for the plan on a phone held sideways', async ({ page, baseURL }) => {
    const { revisions } = await seed(baseURL)
    await page.setViewportSize({ width: 844, height: 390 })
    await page.goto(pathOf(revisions[0]!.links[0]!.url))
    await page.getByRole('button', { name: 'Ouvrir le plan' }).click()
    const viewer = page.getByRole('dialog', { name: 'Plan du document' })
    await expect(viewer.getByText('Page 1 sur 3')).toBeVisible({ timeout: 15_000 })
    const area = await viewer.getByRole('region', { name: 'Plan du document' }).boundingBox()
    // A fifth of the screen is the least that lets a plan be read.
    expect(area?.height ?? 0).toBeGreaterThanOrEqual(390 / 5)
    await expect(viewer.getByRole('button', { name: 'Répondre', exact: true })).toBeInViewport()
  })

  test('text spacing set by the reader (WCAG 1.4.12) hides nothing and adds no sideways scroll', async ({
    page,
    baseURL,
  }) => {
    const { revisions } = await seed(baseURL)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(pathOf(revisions[0]!.links[0]!.url))
    await expect(page.getByRole('heading', { level: 1, name: 'Plan d’étaiement' })).toBeVisible()
    await page.addStyleTag({
      content:
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
    })
    expect(await noSideways(page)).toBeLessThanOrEqual(0)
    // No control may cut its own text: a clipped label is a label nobody can read.
    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, a, label, [role=radio]')]
        .filter((element) => {
          const style = getComputedStyle(element)
          return style.overflow !== 'visible' && element.scrollWidth > element.clientWidth + 1
        })
        .map((element) => element.textContent?.trim().slice(0, 40)),
    )
    expect(clipped).toEqual([])
  })
})

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('nothing runs on its own when the reader asked for no motion', async ({ page, baseURL }) => {
    const { revisions } = await seed(baseURL)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Hold the answer back, so the loading state stays on screen long enough to be looked at.
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route(/\/r\/[^/]+$/, async (route) => {
      await held
      await route.continue()
    })
    const path = pathOf(revisions[0]!.links[0]!.url)
    await page.goto(path, { waitUntil: 'commit' })
    await expect(page.getByRole('status').filter({ hasText: /Chargement/ })).toBeAttached()
    const running = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter((animation) => animation.playState === 'running')
          .filter((animation) => {
            // An animation that lasts a few milliseconds is a state change, not motion.
            const timing = animation.effect?.getComputedTiming()
            return !timing || timing.iterations === Infinity || Number(timing.duration) > 100
          })
          .map(
            (animation) =>
              (animation.effect as KeyframeEffect | null)?.pseudoElement ?? animation.constructor.name,
          ),
      )
    expect(await running(), 'while loading').toEqual([])
    release()

    await expect(page.getByText('Format PDF')).toBeVisible()
    await page.getByRole('button', { name: 'Ouvrir le plan' }).click()
    await expect(
      page.getByRole('dialog', { name: 'Plan du document' }).getByText('Page 1 sur 3'),
    ).toBeVisible({
      timeout: 15_000,
    })
    expect(await running(), 'with the viewer open').toEqual([])
  })
})

test.describe('what a screen reader is given', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the page, the dialog and the page changes are named, and announced once', async ({
    page,
    baseURL,
  }) => {
    const { revisions } = await seed(baseURL)
    await page.goto(pathOf(revisions[0]!.links[0]!.url))
    await expect(page.getByRole('heading', { level: 1, name: 'Plan d’étaiement' })).toBeVisible()
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('radiogroup', { name: 'Votre réponse' })).toBeVisible()

    await page.getByRole('button', { name: 'Ouvrir le plan' }).click()
    const viewer = page.getByRole('dialog', { name: 'Plan du document' })
    await expect(viewer.getByText('Page 1 sur 3')).toBeVisible({ timeout: 15_000 })

    // The canvas is a picture of the plan: it has a name, and the download is one control away.
    await expect(viewer.locator('canvas')).toHaveAccessibleName('Plan, page 1 sur 3, en image')
    await expect(viewer.getByRole('link', { name: 'Télécharger le plan' })).toHaveAttribute('download', '')

    // One live region says the page, and it changes with the page.
    const announcements = viewer.getByRole('status').filter({ hasText: /Page \d sur 3/ })
    await expect(announcements).toHaveCount(1)
    await viewer.getByRole('button', { name: 'Page suivante' }).click()
    await expect(announcements).toHaveText(/Page 2 sur 3/)
    await expect(announcements).toHaveCount(1)

    // Behind the dialog, the page is hidden from the reader.
    await expect(page.getByRole('radiogroup', { name: 'Votre réponse' })).toHaveCount(0)
  })

  test('the accessibility tree of the page keeps its order and its names', async ({ page, baseURL }) => {
    const { revisions } = await seed(baseURL)
    await page.goto(pathOf(revisions[0]!.links[0]!.url))
    await expect(page.getByText('Format PDF')).toBeVisible()
    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - main:
        - heading "Plan d’étaiement" [level=1]
        - heading "Plan du document" [level=2]
        - button "Ouvrir le plan"
        - link "Télécharger le plan"
        - region "Votre réponse":
          - heading "Votre réponse" [level=2]
          - radiogroup "Votre réponse":
            - radio "Visé sans observation"
    `)
    await expect(page.getByRole('textbox', { name: 'Commentaire' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Envoyer ma réponse' })).toBeVisible()
  })
})

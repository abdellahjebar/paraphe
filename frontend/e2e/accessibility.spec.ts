import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/*
 * Accessibility checked in a real browser, with axe, in both themes. A real browser is needed for what the
 * jsdom tests cannot see: colour contrast, focus order, the computed accessible names.
 *
 * Every page the interface offers today is listed here; a new page is added to the list when it is built.
 * The standard is WCAG 2.2 level AA.
 */
const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@exemple.test',
  password: process.env.E2E_ADMIN_PASSWORD ?? '',
}
// The new account, which must choose its password at first sign-in. The tests below only look at that page: they never
// change the password, so the end-to-end scenario that does can still use the temporary one.
const NEWCOMER = {
  email: process.env.E2E_NEW_EMAIL ?? 'nouvelle@exemple.test',
  password: process.env.E2E_NEW_PASSWORD ?? '',
}
const THEME_KEY = 'paraphe-theme'
const THEMES = ['light', 'dark'] as const
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const PUBLIC_PAGES = [
  { name: 'sign-in', path: '/connexion', heading: 'Connexion' },
  { name: 'unknown address', path: '/une/adresse/inconnue', heading: 'Cette page n’existe pas' },
  { name: 'reviewer page, unusable link', path: '/relecture/un-jeton-de-test', heading: 'Ce lien ne fonctionne plus' },
]

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  return results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.help}\n` +
      violation.nodes.map((node) => `    ${node.target.join(' ')}`).join('\n'),
  )
}

for (const theme of THEMES) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
        THEME_KEY,
        theme,
      ] as const)
    })

    for (const { name, path, heading } of PUBLIC_PAGES) {
      test(`${name} has no violation`, async ({ page }) => {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()

        expect(await scan(page)).toEqual([])
      })
    }

    test('projects page, signed in, has no violation', async ({ page }) => {
      expect(ADMIN.password, 'E2E_ADMIN_PASSWORD must be set').not.toBe('')
      await page.goto('/connexion')
      await page.getByLabel('Adresse e-mail').fill(ADMIN.email)
      await page.getByLabel('Mot de passe', { exact: true }).fill(ADMIN.password)
      await page.getByRole('button', { name: 'Se connecter' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Mes chantiers' })).toBeVisible()

      expect(await scan(page)).toEqual([])
    })

    test('sign-in with an error shown has no violation', async ({ page }) => {
      await page.goto('/connexion')
      await page.getByRole('button', { name: 'Se connecter' }).click()
      await expect(page.getByText('Saisissez votre adresse e-mail.')).toBeVisible()

      expect(await scan(page)).toEqual([])
    })

    async function signInAsNewcomer(page: Page) {
      expect(NEWCOMER.password, 'E2E_NEW_PASSWORD must be set').not.toBe('')
      await page.goto('/connexion')
      await page.getByLabel('Adresse e-mail').fill(NEWCOMER.email)
      await page.getByLabel('Mot de passe', { exact: true }).fill(NEWCOMER.password)
      await page.getByRole('button', { name: 'Se connecter' }).click()
      await expect(
        page.getByRole('heading', { level: 1, name: 'Choisissez votre mot de passe' }),
      ).toBeVisible()
    }

    test('password page for a new account has no violation', async ({ page }) => {
      await signInAsNewcomer(page)

      expect(await scan(page)).toEqual([])
    })

    test('password page with an error shown has no violation', async ({ page }) => {
      await signInAsNewcomer(page)
      await page.getByRole('button', { name: 'Enregistrer et continuer' }).click()
      await expect(page.getByText('Saisissez votre mot de passe provisoire.')).toBeVisible()

      expect(await scan(page)).toEqual([])
    })
  })
}

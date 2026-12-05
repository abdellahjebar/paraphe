import { expect, test, type Page } from '@playwright/test'
import { seedReview } from '../scripts/seed-review.mjs'

/*
 * The reviewer's page against the real backend, with a made-up site created through the API for each test
 * (scripts/seed-review.mjs): answer, come back, change the answer, a replaced revision, a revoked link and a link
 * replaced by a new one. Nothing here is real.
 */
const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@exemple.test',
  password: process.env.E2E_ADMIN_PASSWORD ?? '',
}

/** The page of a link, on the server under test: the host in the link is the one the backend was given. */
const pathOf = (url: string) => new URL(url).pathname

async function seed(baseURL: string | undefined, supersede = false) {
  expect(ADMIN.password, 'E2E_ADMIN_PASSWORD must be set').not.toBe('')
  return seedReview({ baseUrl: baseURL ?? 'http://localhost:5173', ...ADMIN, supersede })
}

async function choose(page: Page, answer: string) {
  // The radio is drawn by its card; a click on the card chooses it, as a finger would.
  await page.getByText(answer, { exact: true }).click()
  await expect(page.getByRole('radio', { name: answer })).toBeChecked()
}

test.describe('reviewer page against the real backend', () => {
  test('answers, comes back to the answer, then changes it', async ({ page, baseURL }) => {
    const { revisions } = await seed(baseURL)
    const link = revisions[0]!.links[0]!
    await page.goto(pathOf(link.url))

    await expect(page.getByRole('heading', { level: 1, name: 'Plan d’étaiement' })).toBeVisible()
    await expect(page).toHaveTitle('Relecture – Paraphe')
    await choose(page, 'Visé avec observations')
    await page.getByRole('textbox', { name: 'Commentaire' }).fill('Reprendre l’étaiement file 3.')
    await page.getByRole('button', { name: 'Envoyer ma réponse' }).click()

    await expect(page.getByRole('status').filter({ hasText: 'Réponse enregistrée' })).toBeFocused()
    await expect(page.getByText('Reprendre l’étaiement file 3.')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Réponse enregistrée')).toBeVisible()
    await expect(page.getByText('Visé avec observations')).toBeVisible()

    await page.getByRole('button', { name: 'Modifier ma réponse' }).click()
    await expect(page.getByRole('radio', { name: 'Visé avec observations' })).toBeFocused()
    await choose(page, 'Non conforme')
    await page.getByRole('button', { name: 'Envoyer ma réponse' }).click()
    await expect(page.locator('[data-slot=value-change]')).toHaveText(
      /Visé avec observations\s*→\s*maintenant : Non conforme/,
    )
    // The link is the credential: it is never written on the page.
    await expect(page.locator('body')).not.toContainText(new URL(link.url).pathname.split('/').pop() ?? '')
  })

  test('says a revision was replaced, and still takes the answer', async ({ page, baseURL }) => {
    const { revisions } = await seed(baseURL, true)
    await page.goto(pathOf(revisions[0]!.links[0]!.url))

    await expect(page.getByText('Un indice plus récent existe')).toBeVisible()
    await choose(page, 'Visé pour information')
    await page.getByRole('button', { name: 'Envoyer ma réponse' }).click()
    await expect(page.getByText('Réponse enregistrée')).toBeVisible()
  })

  test('says a revoked link no longer works', async ({ page, baseURL }) => {
    const { call, project, revisions } = await seed(baseURL)
    const { revision, links } = revisions[0]!
    const link = links[0]!
    await call(
      'POST',
      `/api/projects/${project.id}/revisions/${revision.id}/reviewers/${link.reviewerId}/link/revoke`,
    )

    await page.goto(pathOf(link.url))
    await expect(page.getByRole('heading', { level: 1, name: 'Ce lien ne fonctionne plus' })).toBeVisible()
  })

  test('says a link replaced by a new one no longer works, and the new one does', async ({
    page,
    baseURL,
  }) => {
    const { call, project, revisions } = await seed(baseURL)
    const { revision, links } = revisions[0]!
    const old = links[0]!
    const fresh = (await call(
      'POST',
      `/api/projects/${project.id}/revisions/${revision.id}/reviewers/${old.reviewerId}/link`,
    )) as { url: string }

    await page.goto(pathOf(old.url))
    await expect(page.getByRole('heading', { level: 1, name: 'Ce lien ne fonctionne plus' })).toBeVisible()
    await page.goto(pathOf(fresh.url))
    await expect(page.getByRole('heading', { level: 1, name: 'Plan d’étaiement' })).toBeVisible()
  })
})

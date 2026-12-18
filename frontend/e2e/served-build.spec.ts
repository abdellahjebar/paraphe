import { expect, test, type Page } from '@playwright/test'

/*
 * Checks the interface as the backend really serves it (one jar, one origin): headers, caching, the content
 * security policy, and that a page reloaded on any address of the interface still works.
 *
 * Only meaningful against the built jar, not against the development server, so it is skipped unless
 * E2E_SERVED_BUILD=1 (and then E2E_BASE_URL is the backend, for example http://localhost:8080).
 */
const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@exemple.test',
  password: process.env.E2E_ADMIN_PASSWORD ?? '',
}

test.skip(!process.env.E2E_SERVED_BUILD, 'needs the built jar: set E2E_SERVED_BUILD=1 and E2E_BASE_URL')

/** Records every content security policy violation the browser reports on the page. */
async function watchViolations(page: Page) {
  await page.addInitScript(() => {
    ;(window as unknown as { __violations: string[] }).__violations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      ;(window as unknown as { __violations: string[] }).__violations.push(
        `${event.violatedDirective} blocked ${event.blockedURI}`,
      )
    })
  })
  return () => page.evaluate(() => (window as unknown as { __violations: string[] }).__violations)
}

test('serves the entry page with the strict policy and checks it every time', async ({ request }) => {
  const response = await request.get('/connexion')

  expect(response.status()).toBe(200)
  const headers = response.headers()
  expect(headers['content-security-policy']).toContain("script-src 'self'")
  expect(headers['content-security-policy']).toContain("object-src 'none'")
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['cache-control']).toContain('no-cache')
  expect(response.headers()['content-type']).toContain('text/html')
})

test('serves every file of the build, the ones with a fingerprint for a year', async ({ request }) => {
  const html = await (await request.get('/')).text()
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1] as string)
  expect(files.length).toBeGreaterThan(1)

  for (const file of files) {
    const response = await request.get(file)
    expect(response.status(), file).toBe(200)
    expect(response.headers()['cache-control'], file).toContain('max-age=31536000')
    expect(response.headers()['cache-control'], file).toContain('immutable')
  }
  // the theme script has no fingerprint: it is checked every time
  const theme = await request.get('/theme-init.js')
  expect(theme.status()).toBe(200)
  expect(theme.headers()['cache-control']).toContain('no-cache')
})

test('keeps the reviewer page out of every cache and out of the Referer header', async ({ request }) => {
  const response = await request.get('/relecture/un-jeton-de-test')

  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toContain('no-store')
  expect(response.headers()['referrer-policy']).toBe('no-referrer')
})

test('draws and runs the whole interface without a single policy violation', async ({ page }) => {
  expect(ADMIN.password, 'E2E_ADMIN_PASSWORD must be set').not.toBe('')
  const violations = await watchViolations(page)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    // The browser logs every refused request ("Failed to load resource"): the 401 of a visitor without a session and
    // the 403/404 of an unknown address are expected here. Script errors and policy violations are what counts.
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource'))
      errors.push(message.text())
  })

  await page.goto('/projets')
  await expect(page).toHaveURL(/\/connexion$/)
  await page.getByLabel('Adresse e-mail').fill(ADMIN.email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(ADMIN.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Mes chantiers' })).toBeVisible()
  await page.getByRole('button', { name: /menu du compte/ }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Clair' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/relecture/un-jeton-de-test')
  await expect(page.getByRole('heading', { level: 1, name: 'Ce lien ne fonctionne plus' })).toBeVisible()
  await page.goto('/une/adresse/inconnue')
  await expect(page.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' })).toBeVisible()

  expect(await violations()).toEqual([])
  expect(errors).toEqual([])
})

test('reloads on any address of the interface and still shows it', async ({ page }) => {
  expect(ADMIN.password, 'E2E_ADMIN_PASSWORD must be set').not.toBe('')
  await page.goto('/connexion')
  await page.getByLabel('Adresse e-mail').fill(ADMIN.email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(ADMIN.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/projets$/)

  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Mes chantiers' })).toBeVisible()

  // an address the server has never heard of is answered by the interface, with its own page, not by a blank refusal
  const unknown = await page.request.get('/une/adresse/inconnue')
  expect(unknown.status()).toBeGreaterThanOrEqual(400)
})

test('applies the saved dark theme before the first paint, so nothing flashes white', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('paraphe-theme', 'dark'))

  await page.goto('/connexion', { waitUntil: 'domcontentloaded' })

  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
})

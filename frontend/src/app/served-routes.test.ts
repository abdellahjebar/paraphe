import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RouteObject } from 'react-router'
import { routes } from '@/app/router'

/*
 * The backend serves the interface and must know every address and file of it: a page reloaded on an address it
 * does not know is a blank refusal. These checks read the Java source so that a route added here and forgotten there
 * fails the build instead of failing a person.
 */
// Tests run from the frontend folder (npm test), so the backend is its sibling.
const JAVA = resolve(process.cwd(), '../backend/src/main/java/io/github/abdellahjebar/paraphe') + '/'
const spa = readFileSync(`${JAVA}api/SpaController.java`, 'utf8')
const security = readFileSync(`${JAVA}identity/infrastructure/security/SecurityConfig.java`, 'utf8')
const PUBLIC_DIR = resolve(process.cwd(), 'public')

function quoted(text: string): string[] {
  return [...text.matchAll(/"([^"]+)"/g)].map((match) => match[1] as string)
}

/** The paths the entry page is served for. */
const servedByEntryPage = quoted(/@GetMapping\(\{([\s\S]*?)\}\)/.exec(spa)?.[1] ?? '')
/** The paths the default security chain lets through (the interface's own files). */
const permitted = quoted(/APP_SHELL\s*=\s*\{([\s\S]*?)\};/.exec(security)?.[1] ?? '')

function pathsOf(list: RouteObject[], parent = ''): string[] {
  return list.flatMap((route) => {
    const own = route.path ? (route.path.startsWith('/') ? route.path : `${parent}/${route.path}`) : parent
    const below = route.children ? pathsOf(route.children, own) : []
    return route.path ? [own, ...below] : below
  })
}

/** "/relecture/:token" is written "/relecture/{token}" on the server. */
const frontPaths = [...new Set(pathsOf(routes))]
  .filter((path) => !path.endsWith('*') && path !== '/theme') // the theme page exists in development only
  .map((path) => path.replace(/:(\w+)/g, '{$1}'))

describe('what the backend serves of the interface', () => {
  it('has read the lists it checks against', () => {
    expect(servedByEntryPage.length).toBeGreaterThan(3)
    expect(permitted.length).toBeGreaterThan(5)
    expect(frontPaths.length).toBeGreaterThan(3)
  })

  it.each(frontPaths.filter((path) => path !== '/'))('serves the entry page for %s', (path) => {
    expect(servedByEntryPage, `${path} is a route of the interface but not of SpaController`).toContain(path)
  })

  it('serves the entry page for the root', () => {
    expect(servedByEntryPage).toContain('/')
  })

  it.each(servedByEntryPage.filter((path) => !path.startsWith('/relecture')))(
    'lets the security chain through for %s',
    (path) => {
      expect(
        permitted,
        `${path} is served by SpaController but refused by SecurityConfig.APP_SHELL`,
      ).toContain(path)
    },
  )

  it.each(readdirSync(PUBLIC_DIR))('lets the file %s of the public folder through', (file) => {
    expect(permitted, `/${file} is in frontend/public but not in SecurityConfig.APP_SHELL`).toContain(
      `/${file}`,
    )
  })

  it('lets the built assets through', () => {
    expect(permitted).toContain('/assets/**')
  })
})

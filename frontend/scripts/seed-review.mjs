#!/usr/bin/env node
/*
 * Creates, through the API, a fictitious site ready for the reviewer page: a project (with its default
 * statuses), a work package, two reviewers, a document and a revision with a three-page test plan sent to both reviewers. Prints
 * the reviewers' personal links. Everything is made up: no real site, company, person or plan.
 *
 *   SEED_PASSWORD='<the account's passphrase>' npm run seed:review
 *
 * Settings, from the environment:
 *   SEED_BASE_URL   the backend (default http://localhost:8080)
 *   SEED_EMAIL      an account that may create projects (default admin@exemple.test)
 *   SEED_PASSWORD   its passphrase (required; never written anywhere)
 *   SEED_SUPERSEDE  when "1", sends a second revision afterwards, so the first links show a replaced revision
 *
 * Each run creates a new project; nothing is changed or deleted.
 *
 * The end-to-end tests use the same data: they import `seedReview` and `signedInClient`.
 */
import { pathToFileURL } from 'node:url'

/**
 * A client of the API signed in as one account, with a minimal cookie jar: the session cookie and the CSRF cookie
 * the server hands out. Its `call` throws with the server's code only, never a passphrase or a token.
 */
export async function signedInClient({ baseUrl, email, password }) {
  const base = baseUrl.replace(/\/$/, '')
  const cookies = new Map()

  function remember(response) {
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';')
      const separator = pair.indexOf('=')
      cookies.set(pair.slice(0, separator), pair.slice(separator + 1))
    }
  }

  async function call(method, path, body) {
    const headers = { Accept: 'application/json' }
    if (cookies.size > 0) headers.Cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
    const csrf = cookies.get('XSRF-TOKEN')
    if (method !== 'GET' && csrf) headers['X-XSRF-TOKEN'] = decodeURIComponent(csrf)
    let payload
    if (body instanceof FormData) payload = body
    else if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      payload = JSON.stringify(body)
    }
    const response = await fetch(base + path, { method, headers, body: payload, redirect: 'manual' })
    remember(response)
    const text = await response.text()
    const data = text ? JSON.parse(text) : undefined
    if (!response.ok && !(method === 'GET' && path === '/api/auth/me')) {
      throw new Error(`${method} ${path} answered ${response.status} ${data?.code ?? ''}`.trim())
    }
    return data
  }

  await call('GET', '/api/auth/me') // hands out the CSRF cookie
  const me = await call('POST', '/api/auth/login', { email, password })
  if (me.mustChangePassword)
    throw new Error('This account must choose its own passphrase first, in the interface.')
  return { call }
}

/** A small, valid PDF: three A3 landscape pages with a made-up shoring plan drawn in lines. */
function testPlan() {
  const pages = [1, 2, 3].map((number) => {
    const lines = [
      '0.8 w 40 40 1110 762 re S', // sheet border
      '0.5 w 900 40 250 110 re S', // title block
      ...Array.from({ length: 9 }, (_, i) => `${140 + i * 100} 200 m ${140 + i * 100} 700 l S`), // props
      '120 700 m 1000 700 l S 120 200 m 1000 200 l S', // beams
      `BT /F1 20 Tf 915 115 Td (PLAN D'ETAIEMENT) Tj ET`,
      `BT /F1 12 Tf 915 90 Td (Chantier de demonstration) Tj ET`,
      `BT /F1 12 Tf 915 65 Td (Document fictif - page ${number} / 3) Tj ET`,
    ].join('\n')
    return lines
  })
  const objects = []
  const add = (content) => objects.push(content) // object number = index + 1
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add(
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
  )
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  pages.forEach((content, i) => {
    add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1190 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
    )
    add(`<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`)
  })
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((object, i) => {
    const offset = Buffer.byteLength(pdf, 'latin1')
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const xref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new Blob([Buffer.from(pdf, 'latin1')], { type: 'application/pdf' })
}

async function sendRevision(call, projectId, documentId, label, reviewerIds) {
  const form = new FormData()
  form.append('file', testPlan(), `plan-etaiement-${label}.pdf`)
  form.append('label', label)
  for (const id of reviewerIds) form.append('reviewerIds', id)
  return call('POST', `/api/projects/${projectId}/documents/${documentId}/revisions`, form)
}

/**
 * Creates the made-up site and sends revision A to both reviewers, then revision B when `supersede` is set.
 * Returns the project, the reviewers and, for each revision sent, its summary and the reviewers' links.
 */
export async function seedReview({ baseUrl, email, password, supersede = false }) {
  const { call } = await signedInClient({ baseUrl, email, password })
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const project = await call('POST', '/api/projects', { name: `Chantier de démonstration (${stamp})` })
  const p = `/api/projects/${project.id}`

  // A new project already has the default statuses (VSO, VAO, VPI, NC, REF): the page shows those.
  await call('POST', `${p}/work-packages`, { code: '01', label: 'Gros œuvre' })
  const control = await call('POST', `${p}/participants`, {
    name: 'Bureau de contrôle Exemple',
    role: 'CONTROL_OFFICE',
    email: 'controle@exemple.test',
  })
  const engineering = await call('POST', `${p}/participants`, {
    name: 'Bureau d’études Exemple',
    role: 'ENGINEERING_OFFICE',
    specialty: 'Structure',
    email: 'structure@exemple.test',
  })
  const reviewers = [control, engineering]
  const document = await call('POST', `${p}/documents`, { title: 'Plan d’étaiement', workPackage: '01' })

  const ids = reviewers.map((r) => r.id)
  const revisions = [await sendRevision(call, project.id, document.id, 'A', ids)]
  if (supersede) revisions.push(await sendRevision(call, project.id, document.id, 'B', ids))
  return { call, project, reviewers, revisions }
}

async function main() {
  const password = process.env.SEED_PASSWORD
  if (!password) {
    console.error('SEED_PASSWORD is not set: give the passphrase of the account in the environment.')
    process.exit(2)
  }
  const { project, reviewers, revisions } = await seedReview({
    baseUrl: process.env.SEED_BASE_URL ?? 'http://localhost:8080',
    email: process.env.SEED_EMAIL ?? 'admin@exemple.test',
    password,
    supersede: process.env.SEED_SUPERSEDE === '1',
  })
  const [first, second] = revisions
  console.log(`Project: ${project.name}`)
  console.log('Links of revision A:')
  for (const link of first.links) {
    const who = reviewers.find((r) => r.id === link.reviewerId)?.name ?? link.reviewerId
    console.log(`  ${who}: ${link.url}`)
  }
  if (second) {
    console.log('Revision B sent: the links above now show a replaced revision. Links of revision B:')
    for (const link of second.links) console.log(`  ${link.url}`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}

import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createQueryClient } from '@/lib/query'
import {
  documentUrl,
  isUnusableLink,
  sortStatuses,
  useGiveOpinion,
  useMarkSeen,
  useReviewerPage,
  type ReviewerPageData,
  type StatusOption,
} from '@/features/review/reviewerApi'
import { ApiError } from '@/lib/api/errors'

const TOKEN = 'un-jeton-de-test-0123456789abcdefghijklmnopqrs'

const PAGE: ReviewerPageData = {
  documentTitle: 'Plan d’étaiement',
  revisionLabel: 'B',
  revisionSequence: 2,
  revisionSuperseded: false,
  linkExpiresAt: '2027-01-04T14:31:05Z',
  availableStatuses: [
    { code: 'NC', label: 'Non conforme', effect: 'BLOCKING' },
    { code: 'VAO', label: 'Visé avec observations', effect: 'APPROVING_WITH_RESERVES' },
    { code: 'VPI', label: 'Visé pour information', effect: 'INFORMATIVE' },
    { code: 'VSO', label: 'Visé sans observation', effect: 'APPROVING' },
  ],
  myLastOpinion: null,
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function server(answer: (request: Request) => Response | Promise<Response>) {
  const requests: Request[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      requests.push(request.clone())
      return answer(request)
    }),
  )
  return requests
}

function wrapper() {
  const client = createQueryClient()
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  }
}

describe('reviewer API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('offers the answers from the most favourable to the most blocking', () => {
    const order = sortStatuses(PAGE.availableStatuses as StatusOption[]).map((status) => status.code)
    expect(order).toEqual(['VSO', 'VAO', 'VPI', 'NC'])
  })

  it('keeps the server order between answers with the same effect', () => {
    const order = sortStatuses([
      { code: 'NC', label: 'Non conforme', effect: 'BLOCKING' },
      { code: 'REF', label: 'Refusé', effect: 'BLOCKING' },
    ]).map((status) => status.code)
    expect(order).toEqual(['NC', 'REF'])
  })

  it('treats any refusal of the link as an unusable link, and nothing else', () => {
    expect(isUnusableLink(new ApiError(404, 'NOT_FOUND'))).toBe(true)
    expect(isUnusableLink(new ApiError(0, 'NETWORK_ERROR'))).toBe(false)
    expect(isUnusableLink(new Error('boom'))).toBe(false)
  })

  it('points at the plan on our own origin, with the link escaped', () => {
    expect(documentUrl('a/b')).toBe('/r/a%2Fb/document')
  })

  it('reads the page with the link and asks nothing about a session', async () => {
    const requests = server(() => json(200, PAGE))
    const { wrapper: Wrapper } = wrapper()

    const { result } = renderHook(() => useReviewerPage(TOKEN), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.data).toEqual(PAGE))
    expect(requests.map((request) => `${request.method} ${new URL(request.url).pathname}`)).toEqual([
      `GET /r/${TOKEN}`,
    ])
  })

  it('does not ask again when the link is refused', async () => {
    const requests = server(() => json(404, { status: 404, code: 'NOT_FOUND' }))
    const { wrapper: Wrapper } = wrapper()

    const { result } = renderHook(() => useReviewerPage(TOKEN), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(isUnusableLink(result.current.error)).toBe(true)
    expect(requests).toHaveLength(1)
  })

  it('says the page is seen with a write that carries no CSRF token and no cookie', async () => {
    const requests = server(() => new Response(null, { status: 204 }))
    const { wrapper: Wrapper } = wrapper()

    const { result } = renderHook(() => useMarkSeen(TOKEN), { wrapper: Wrapper })
    await act(() => result.current.mutateAsync())

    expect(requests).toHaveLength(1)
    expect(requests[0]?.method).toBe('POST')
    expect(new URL(requests[0]?.url ?? '').pathname).toBe(`/r/${TOKEN}/seen`)
    expect(requests[0]?.headers.get('X-XSRF-TOKEN')).toBeNull()
  })

  it('sends the answer with the comment trimmed, then reads the page again', async () => {
    const requests = server((request) =>
      request.method === 'POST' ? json(200, { recorded: true, revisionSuperseded: false }) : json(200, PAGE),
    )
    const { wrapper: Wrapper } = wrapper()
    const page = renderHook(() => useReviewerPage(TOKEN), { wrapper: Wrapper })
    await waitFor(() => expect(page.result.current.data).toBeDefined())

    const { result } = renderHook(() => useGiveOpinion(TOKEN), { wrapper: Wrapper })
    await act(() => result.current.mutateAsync({ statusCode: 'VAO', comment: '  Reprendre la file 3.  ' }))

    const post = requests.find((request) => request.method === 'POST')
    expect(await post?.json()).toEqual({ statusCode: 'VAO', comment: 'Reprendre la file 3.' })
    await waitFor(() => expect(requests.filter((request) => request.method === 'GET')).toHaveLength(2))
  })

  it('leaves the comment out when there is none', async () => {
    const requests = server(() => json(200, { recorded: true, revisionSuperseded: true }))
    const { wrapper: Wrapper } = wrapper()

    const { result } = renderHook(() => useGiveOpinion(TOKEN), { wrapper: Wrapper })
    const receipt = await act(() => result.current.mutateAsync({ statusCode: 'VSO', comment: '   ' }))

    expect(await requests[0]?.json()).toEqual({ statusCode: 'VSO' })
    expect(receipt).toEqual({ recorded: true, revisionSuperseded: true })
  })
})

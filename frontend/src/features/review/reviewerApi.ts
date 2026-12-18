import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { isApiError } from '@/lib/api/errors'
import type { components } from '@/lib/api/schema'

export type ReviewerPageData = components['schemas']['ReviewerPage']
export type StatusOption = components['schemas']['StatusOption']
export type OpinionEffect = StatusOption['effect']
export type OpinionAccepted = components['schemas']['OpinionAccepted']

/** The longest comment the server accepts (`OpinionRequest.comment`, `@Size(max = 5000)`). */
export const COMMENT_MAX_LENGTH = 5000

/**
 * The reviewer's link is the credential: it is kept in memory only, under this key, and sent to nothing but
 * our own `/r/` API. It is never written to the address of another request, to storage or to a log.
 */
export function reviewerKey(token: string) {
  return ['reviewer', token] as const
}

/** The address of the plan, served by our own origin with the link as its only credential. */
export function documentUrl(token: string): string {
  return `/r/${encodeURIComponent(token)}/document`
}

/**
 * The plan, read once as a file in memory: every reading of it is written in the audit log, so it is not read again
 * when the page is, nor when the viewer is opened a second time. It has its own key for that reason: the page key is
 * invalidated after an answer. The link is sent to our own origin only, with no cookie.
 */
export function usePlanFile(token: string, enabled: boolean) {
  return useQuery({
    queryKey: ['reviewer-plan', token] as const,
    enabled,
    queryFn: async () => {
      const response = await fetch(documentUrl(token), { credentials: 'omit' })
      if (!response.ok) throw new Error(`The plan answered ${response.status}`)
      return response.blob()
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  })
}

/**
 * The server lists the statuses by code; the page offers them from the most favourable to the most blocking,
 * the order a reviewer reads a decision in. Statuses with the same effect keep their order.
 */
const EFFECT_ORDER: Record<OpinionEffect, number> = {
  APPROVING: 0,
  APPROVING_WITH_RESERVES: 1,
  INFORMATIVE: 2,
  BLOCKING: 3,
}

export function sortStatuses(statuses: readonly StatusOption[]): StatusOption[] {
  return [...statuses].sort((a, b) => EFFECT_ORDER[a.effect] - EFFECT_ORDER[b.effect])
}

/**
 * A link the server refuses (expired, revoked, replaced or malformed) is answered with 404, whatever the
 * reason, so that the answer says nothing about the link (decision 26).
 */
export function isUnusableLink(error: unknown): boolean {
  return isApiError(error) && error.code === 'NOT_FOUND'
}

/** What the reviewer may see: the document, the revision, the answers offered and their own last answer. */
export function useReviewerPage(token: string) {
  return useQuery({
    queryKey: reviewerKey(token),
    queryFn: async () => {
      const { data } = await api.GET('/r/{token}', { params: { path: { token } } })
      if (!data) throw new Error('The reviewer page answered without content')
      return data
    },
    // A refused link is not asked again (the query client retries only a server it could not reach), and the
    // page does not change by itself: it is read again after an answer is sent.
    staleTime: Infinity,
  })
}

/**
 * Tells the server a person, not a mail scanner, has the page in hand. Called once, after the first real
 * gesture (opening the plan, choosing an answer), as the server asks: loading the page alone proves nothing.
 */
export function useMarkSeen(token: string) {
  return useMutation({
    mutationFn: async () => {
      await api.POST('/r/{token}/seen', { params: { path: { token } } })
    },
  })
}

export interface OpinionInput {
  statusCode: string
  comment: string
}

/** Sends the answer. The page is then read again, so the answer the server kept is the one shown. */
export function useGiveOpinion(token: string) {
  const client = useQueryClient()
  return useMutation<OpinionAccepted, Error, OpinionInput>({
    mutationFn: async ({ statusCode, comment }) => {
      const trimmed = comment.trim()
      const { data } = await api.POST('/r/{token}/opinion', {
        params: { path: { token } },
        body: { statusCode, ...(trimmed ? { comment: trimmed } : {}) },
      })
      if (!data) throw new Error('The answer was accepted without a receipt')
      return data
    },
    onSuccess: () => client.invalidateQueries({ queryKey: reviewerKey(token) }),
  })
}

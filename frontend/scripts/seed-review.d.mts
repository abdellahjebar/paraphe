/** Types of scripts/seed-review.mjs, for the end-to-end tests that reuse it. */
export interface LinkView {
  reviewerId: string
  url: string
  expiresAt: string
}
export interface SeededRevision {
  revision: { id: string; label: string }
  links: LinkView[]
}
export interface SeedClient {
  call: (method: string, path: string, body?: unknown) => Promise<unknown>
}
export function signedInClient(options: {
  baseUrl: string
  email: string
  password: string
}): Promise<SeedClient>
export function seedReview(options: {
  baseUrl: string
  email: string
  password: string
  supersede?: boolean
}): Promise<
  SeedClient & {
    project: { id: string; name: string }
    reviewers: { id: string; name: string }[]
    revisions: SeededRevision[]
  }
>

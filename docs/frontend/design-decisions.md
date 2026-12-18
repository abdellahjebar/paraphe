# Design decisions

Decisions that shape the interface, with the evidence behind each one.

**Status: provisional.** Nothing here has been tested with end users yet. Each row says how strong
its evidence is and what would change it.

| Level | Meaning |
|---|---|
| **Measured** | Checked on the files or computed by a script |
| **Standard** | Required or recommended by a published standard or guideline |
| **Judgement** | Reasoned choice, no direct evidence |
| **To test** | Needs real devices or real users |

## Principles

| # | Decision | Evidence |
|---|---|---|
| 1 | French only for now. Texts are centralised so another language can be added. | Judgement |
| 2 | Responsive from 320 to 2560 px; no two-dimensional scrolling at 320 px, except for the data table itself. | Standard (WCAG 1.4.10) |
| 3 | The reviewer page is designed mobile first; the follow-up and set-up screens desktop first. Both work everywhere. | Judgement |
| 4 | Colour never carries a state alone: colour, icon shape and label together. | Standard (WCAG 1.4.1) |
| 5 | Formal register ("vous") everywhere. | Judgement |
| 6 | Light theme by default, dark theme chosen by the user. | Standard (NN/g dark mode) |

## Typography

| # | Decision | Evidence |
|---|---|---|
| 7 | Inter 4.1, self-hosted, one variable WOFF2 file (weights 400 to 700, optical size), Latin and Latin Extended. Provenance: `frontend/third-party/inter/PROVENANCE.md`. | Measured (91 KB, SIL OFL 1.1); the font of reference for business tools (Atlassian Sans is derived from it, Shopify Polaris uses it) |
| 8 | System font stack as fallback, with `size-adjust` to avoid a visible jump on load. | Standard (web.dev) |
| 9 | Fixed-width figures (`tabular-nums`) in tables, dates and counts; slashed zero (`slashed-zero`) in references and codes. | Measured (Inter's `tnum` and `zero` features) |
| 10 | Base size 15 px in the follow-up, 16 px or more on the reviewer page. | Judgement (x-height 7.3 px, against 6.8 px for the 11 pt font of the current spreadsheet) |
| 11 | Line height 1.5 for running text, line length about 70 characters. | Standard (WCAG 1.4.12), judgement |
| 12 | Ordinary no-break space (U+00A0) before `:` `;` `!` `?` and inside numbers. | Measured (U+202F is absent from the subset) |
| 13 | Codes and tokens are never set in a font where "I" and "l" look alike: Inter's lowercase l with a tail (`cv05`) is on everywhere. | Measured |

## Colour

| # | Decision | Evidence |
|---|---|---|
| 14 | The shadcn/ui theme "Blue on Mist": slightly cool grey neutrals, one blue for actions (buttons, links, focus, selection) and nothing else; four state colours (green, amber, red, grey) that never use the blue. Source and changes: `frontend/third-party/shadcnpreset-blue-on-mist/PROVENANCE.md`. | Judgement (owner's choice), in line with Carbon, Fluent 2, Primer and Radix: neutrals dominate, one accent for interaction, state colours apart |
| 15 | Text at 4.5:1 or more; field borders, the main button and focus at 3:1 or more, in both themes. | Measured (28 pairs per theme, `src/styles/theme.test.ts`), Standard (WCAG 1.4.3, 1.4.11) |
| 16 | Eight states: approved, approved with reserves, pending, to revise, acknowledged, not sent, to chase, late. | Judgement, vocabulary to confirm |
| 17 | "To chase" is outlined, "late" is filled, so they differ even without colour. | Judgement |
| 18 | Status codes (VSO, VAO, REF) stay visible next to the label. | Judgement |
| 19 | Real borders and SVG icons so the interface survives forced-colours mode. | Standard (MDN), to test |

## Structure and components

| # | Decision | Evidence |
|---|---|---|
| 20 | Standard density by default, compact on request. | Judgement |
| 21 | The follow-up opens on "to handle", grouped by document; the full table is one click away. | Judgement |
| 22 | Table: readable first column, frozen header and first column, visible filters. | Standard (NN/g) |
| 23 | Entering an answer on behalf of a reviewer uses a side panel, not a modal. Modals are for confirmations. | Standard (NN/g) |
| 24 | Targets: 56 px for the reviewer's choices; buttons and fields 36 px, the size of the chosen components (shadcn/ui new-york-v4, owner's choice, 2026-12-05); never below 24 px. On a touch screen (`pointer: coarse`) fields, buttons and the show-password control of the sign-in and password pages are 44 px, written for the phone first (owner's choice, 2026-12-05); the rest of the interface follows when its screens are built. | Standard (WCAG 2.5.8, Apple HIG) |
| 25 | Sticky headers must not hide the focused element (`scroll-padding`). | Standard (WCAG 2.4.11) |
| 25a | Motion: short (150, 260, 380 ms), springs on `transform` and `opacity` only, from GodUI; with reduced motion, no scale and no travel, and every duration shortened. Motion never carries information on its own. | Judgement (owner's choice), Standard (WCAG 2.3.3) |
| 25b | Sign-in and password pages: two columns from the shadcn block `login-02`, the form on the left, a blue brand panel on the right: on a plan grid, a construction drawing drawn line by line, an approval stamp that lands ("Visé", or "Dernière étape" beside the password choice), a paraphe traced in its title block, a light running once along the grid; then the tagline and the steps of a visa. Drawn in SVG in the code and animated in CSS, no animation library; everything has stopped before five seconds (WCAG 2.2.2). The panel is decorative, hidden from screen readers. Phone first: on a phone there is no panel, the logo and the form sit at the top of the screen; on a tablet the panel is a band across the top with the drawing; from 1024 px the two columns, the panel the larger one from 1280 px. It enters once, with the GodUI motion, and is already in place with reduced motion. | Owner's choice (2026-12-05), judgement |
| 25c | New password: the rules of the server the page can check (length, variety, no service or account name) are listed under the field and ticked off while typing, always visible; the length has a bar and a counter. No strength meter. A screen reader hears the number of rules met when it changes, not at each key. The server stays the authority and also refuses common passwords. | Owner's choice (2026-12-05), Standard (NIST SP 800-63B-4) |

## Reviewer page and trust

| # | Decision | Evidence |
|---|---|---|
| 26 | An unusable link gets an honest but non-specific message (expired, replaced or incomplete). The server answer stays identical. | Judgement |
| 27 | Each link comes with a ready-made message, and copying the bare link is always possible. | Judgement, to validate |
| 28 | The page shell is neutral: no document or company name in the title or in link previews. | Judgement, to test |
| 29 | PDF: capped resolution, rendered on demand, with an "open in the phone's viewer" fallback. | To test on a large real plan |
| 30 | No external font or script; strict content security policy. | Standard |
| 56 | The reviewer has one page, on a phone and on a computer: the document, the plan, the answer. Once sent, the answer kept by the server replaces the form and can be changed while the link is valid. On a computer the plan and the answer sit side by side; the plan opens full screen like a real reader, with a "Répondre" button always in reach (issue #56). The plan is read once and kept in memory (each reading is audited); the card shows its pages and size only once it has been read; pages turn with the buttons or Page up and Page down, the arrows keep scrolling a zoomed page. | Judgement, to test with a reviewer |

## Sending

| # | Decision | Evidence |
|---|---|---|
| 31 | Paraphe sends the e-mails itself, with a dated proof of sending (ADR 0007 to come). | Judgement |
| 32 | Copy the link, copy the message, share on WhatsApp from the contractor's own number. | Judgement |
| 33 | No WhatsApp Business API for now. | Judgement |

## Forms and wording

| # | Decision | Evidence |
|---|---|---|
| 34 | Labels are visible, above the field, short, sentence case, no colon. A placeholder never replaces a label. | Standard (GOV.UK text input) |
| 35 | Hint text only when most people need it: one short sentence, no link. | Standard (GOV.UK) |
| 36 | Optional fields are marked "(facultatif)"; required fields are not marked. | Judgement |
| 37 | Validation on submit. After a first error, fields are re-checked as the person corrects them. Nothing the person typed is cleared. | Standard (GOV.UK error message), judgement |
| 38 | An error about a field is shown under that field only, with a small icon, the field's border in red and its label unchanged; the focus goes to the first field in error, which reads the message as its description, with a hidden "Erreur :" prefix. An error about the form as a whole (wrong credentials, lock-out, server down) is one quiet line above the button, read once (`role="alert"`). No summary box at the top: the forms have two or three fields (owner's choice, 2026-12-05, replacing the GOV.UK summary). | Standard (WCAG 3.3.1, 3.3.3), owner's choice |
| 39 | An error says what went wrong and how to fix it, reusing the words of the label. No "veuillez", no "invalide", no "une erreur est survenue". | Standard (GOV.UK), adapted to French |
| 40 | No `type="number"`; `inputmode` for numbers; `spellcheck="false"` for e-mail addresses and codes; no `maxlength` that blocks typing (a counter instead). | Standard (GOV.UK) |
| 41 | `autocomplete` on every field that has a known purpose; paste and password managers are never blocked. | Standard (WCAG 1.3.5, 3.3.8) |
| 42 | Password: show/hide control, no composition rules, no periodic change. | Standard (NIST SP 800-63B-4) |
| 43 | Buttons say what they do ("Envoyer mon avis", "Se connecter"); one primary button per screen; a visible loading state; the action cannot be sent twice. | Judgement |
| 44 | Destructive confirmations name the object and the consequence. | Judgement |
| 45 | Dates are written jj/mm/aaaa, shown in the site's time zone and stored in UTC. | Judgement |
| 46 | A recorded answer is confirmed inline and stays visible; a toast alone is never the only confirmation. | Judgement |
| 47 | The interface never shows a backend message: it maps stable error codes to French wording. | Judgement |

## Backend gaps found while checking forms

All four were closed on 2026-10-15.

| Gap | Standard | Resolution |
|---|---|---|
| Minimum password length was 12; a password used alone should have at least 15. | NIST SP 800-63B-4 | Minimum 15, maximum 128 code points |
| No check against lists of common passwords. | NIST SP 800-63B-4 | Embedded refusal list (entries of 15 characters or more) and a refusal of the account and service names |
| The 64-character maximum could be reached by 72 bytes first (bcrypt) with accented characters. | NIST: allow at least 64 characters | Argon2id after NFC normalisation; bcrypt hashes upgraded at sign-in |
| Validation messages were English text. | Decision 47 | Stable `code` on every error, `errors` for fields |

## Interaction and accessibility

| # | Decision | Evidence |
|---|---|---|
| 48 | Confirmations and results use `role="status"`; errors use `role="alert"`; a busy state is announced. | Standard (WCAG 4.1.3) |
| 49 | Modal dialogs: focus moves inside on open and returns to the opener on close; Tab stays inside; Escape closes; for an irreversible action the least destructive button is focused first. | Standard (WAI-ARIA Authoring Practices) |
| 50 | The reviewer's answer choices are a real radio group: one tab stop, arrow keys change the choice. | Standard (WAI-ARIA Authoring Practices) |
| 51 | The file drop zone always offers a plain "choose a file" button; nothing requires dragging. | Standard (WCAG 2.5.7) |
| 52 | The contractor session warns before it expires, gives at least 20 seconds to extend it, and keeps what was typed. | Standard (WCAG 2.2.1) |
| 53 | A multi-step action never asks again for something already given. | Standard (WCAG 3.3.7) |
| 54 | Plans are usually untagged PDFs, so they cannot be made accessible from our side; the comment field and a download link are always offered. | Standard (tagged-PDF support in PDF.js), judgement |
| 55 | "Opened" is a weak signal: a mail scanner that runs scripts can set it. It is shown as "link opened", never as proof that a person read the plan. | Judgement, see backend gaps |
| 57 | A plan that cannot be drawn costs the plan only: whether the server fails, the file is not a PDF or PDF.js throws while drawing, the page keeps its answer form and offers the download and the device's own viewer. | Found by an end-to-end test (issue #57); it took the whole page down before |
| 58 | The picture of a plan page has a name for screen readers ("Plan, page 2 sur 3, en image"), and the download link sits in the viewer's own controls, on a phone and on a computer, not only on the card. | Standard (WCAG 1.1.1), decision 54 |

## Backend gaps found while checking interaction

Closed on 2026-10-15.

| Gap | Why it mattered | Resolution |
|---|---|---|
| The server marked a link as opened on the first `GET /r/{token}`. | Mail-security scanners that run scripts could trigger it. | Reading is side-effect free; `POST /r/{token}/seen`, called after a real gesture, records the opening |
| The idle time-out (8 hours) was long and the interface had no way to know it. | WCAG 2.2.1 needs a warning and a way to extend. | 60 minutes, configurable; the user answers carry `sessionIdleTimeoutSeconds`; any call extends the session |

*Correction: an earlier version of this document said no session time-out was configured. That was wrong: 8 hours was set
explicitly in `application.yaml`.*

## Name

No product called "Paraphe" for site approval tracking turned up in a web search. Related products exist
(electronic "parapheur" tools for administrations, and site document tools that handle approvals), so the
word is close to a generic term. A trademark search (INPI, OMPIC) is still to do before publication.

The logo (2026-12-05) is a lowercase p in a blue square, generated with Recraft on a paid plan and chosen by the
owner; its rules, origin and every change are in [brand.md](brand.md). The trademark search covers the mark too
(INPI, OMPIC, EUIPO).

## Rejected

| Rejected | Reason |
|---|---|
| Inter | Proportional figures by default; "I" and "l" nearly identical |
| A blue accent | The primary button and the "pending" state would both be blue |
| Warm stone neutrals | Too close to the amber of the attention states |
| Right-click menu as the only path | Invisible, absent on touch |
| Full calendar widget | No screen needs it yet |
| Decorative animated effects | No relation to a tool whose value is proof |

## Still open

| Question | How to settle it |
|---|---|
| Format and weight of the real plans | A real plan, anonymised |
| Rendering on real Windows, Android and iOS devices | Device tests |
| Direct sunlight, dark theme in practice | Tests in situ |
| Reaction of the first user and two reviewers | Observation session |
| What VoiceOver and TalkBack really say on the reviewer page | Device test: the end-to-end tests read the accessibility tree, not a screen reader |
| Domain name for outbound e-mail | Owner decision, before the e-mail step |

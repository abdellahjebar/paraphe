# Interface components

Which components the interface is built from, where each one comes from, and what was changed.
The reasoning behind the choices is in [design-decisions.md](design-decisions.md) and
[ADR 0006](../architecture/adr/0006-web-interface.md).

## Principle

One base of primitives, and for each precise need one chosen building block. Never two complete component
libraries side by side.

| Need | Source |
|---|---|
| Primitives (button, field, dialog, menu, tabs...) | GodUI (shadcn/ui new-york-v4 on Radix, with CSS motion), and shadcn/ui new-york-v4 for what GodUI does not have; copied into `frontend/src/components/ui/` |
| Blocks adapted from a third party | `frontend/src/components/blocks/`, with a provenance header |
| Page blocks (error pages, choice cards, tables, app shell...) | Dashboardblocks, **free blocks only** (MIT); provenance and rules in `frontend/third-party/dashboardblocks/PROVENANCE.md` |
| PDF viewer | react-pdf (MIT) on PDF.js (Apache-2.0), loaded on the reviewer's page only |
| Our own components (status badge, reviewer cell, PDF viewer...) | `frontend/src/components/app/` |
| Table | TanStack Table, dressed with the primitives |
| Forms | React Hook Form and Zod, with the `Field` primitive |
| Icons, notifications | Lucide, Sonner |

A third-party component is never used directly in a screen: it goes through `blocks/` or `app/`, so that its
adaptation and its provenance stay visible.

## Adoption grid

A component enters the repository only if it passes this grid.

| Criterion | Requirement |
|---|---|
| Licence | Compatible with a public repository; the text was read, not assumed |
| Network | No request to another origin (font, image, script): the content security policy would block it |
| Dependencies | None added without a reason; weight measured |
| Accessibility | Keyboard, visible focus, accessible name, contrast, checked with axe |
| Consistency | Uses theme tokens, never a colour written in a component |
| Language | No text written in a component; texts come from the French message file |
| Provenance | Source, licence, date and changes recorded here |
| Decision | Adopted, adapted or rejected, with the reason |

## Register

Since 2026-12-05 (issue #43), every primitive is drawn in one style, shadcn/ui **new-york-v4** on **Radix**. The motion
comes from GodUI (MIT): springs as CSS `linear()` easings, `transform` and `opacity` only, reduced motion respected.
Provenance and every change: `frontend/third-party/godui/PROVENANCE.md`. The earlier components (Base UI, style Nova,
2026-10-16) were replaced.

Every component below goes through `npm run ui:normalize` (our `cn()`, focus ring at full strength) and takes its texts
from `src/lib/texts.fr.ts` (checked by `src/components/ui/no-hard-coded-text.test.ts`).

| Component | Source | Adapted | Note |
|---|---|---|---|
| Button | GodUI | none | Spring press (scale); 36 px by default, see decision 24 |
| Input, Textarea | GodUI | none | Border uses `--input` (3:1) |
| Input Group | GodUI | Lint exception with its reason | Field with an icon or a button inside (search) |
| Checkbox, Radio Group, Switch | GodUI | none | The reviewer's answer is a real radio group (decision 50) |
| Select | GodUI | none | |
| Calendar | GodUI | none | Dates written jj/mm/aaaa (decision 45) |
| Dialog, Alert Dialog | GodUI | Close label from our texts | Alert Dialog is used for the session warning: focus on "stay connected", Escape means "I am here" |
| Sheet | GodUI | Close label from our texts | Navigation panel on a narrow screen; side panel for a document (decision 23) |
| Sidebar | GodUI | Toggle label and panel title from our texts; indexed access checked | Application frame |
| Dropdown Menu, Popover, Tooltip | GodUI | none | Tooltip needs `TooltipProvider`, mounted in `AppLayout` |
| Tabs, Collapsible | GodUI | none | |
| Command | GodUI | Default title and description from our texts | Quick search |
| Progress, Skeleton | GodUI | none | Hide a skeleton from assistive technology when it is only decoration |
| Sonner (toaster) | GodUI | Follows our theme module instead of `next-themes`; edge `--input` | A toast is never the only confirmation (decision 46) |
| Field | shadcn/ui | `FieldError` has a small icon and the hidden "Erreur :" prefix, and no `role="alert"`: the focus goes to the field, which reads it as its description | Decision 38 |
| Label, Card, Alert, Badge, Avatar, Separator | shadcn/ui | none | Alert carries `role="alert"`: use it only for real warnings |
| Breadcrumb | shadcn/ui | Labels from our texts | |
| Spinner | shadcn/ui | Label from our texts | Announce the busy state where it matters (decision 48) |

A button that is busy stays focusable: it gets `aria-disabled` instead of `disabled`, and the action checks that nothing
is already being sent (decision 43).

## Blocks

| Block | Decision | Note |
|---|---|---|
| `login-02` (shadcn registry, chosen by the owner, read in full on 2026-12-05) | **Adopted for the sign-in and password pages** (replaces `login-05`) | Kept: the two columns, the brand at the top of the form column, the form centred below it. Changed: the image becomes the brand panel (a band above the form on a narrow screen), the logo replaces the placeholder name, `max-w-sm` instead of `max-w-xs`, the reset and sign-up links become one sentence saying whom to ask, the social button is removed, every text from `texts.fr.ts`. Stored unchanged, with its provenance, in `frontend/third-party/shadcn-login-02/`; the frame is `features/auth/AuthLayout.tsx` (decision 25b). |
| `login-05` (shadcn registry, supplied by the owner, read in full on 2026-11-02) | **Replaced by `login-02`** (2026-12-05); was adopted for the sign-in page | Kept: the layout, a centred narrow column (name, title, one line of help, fields, button). Changed: the password field is added, the social buttons, the "Sign up" link and the terms notice are removed, every text comes from `texts.fr.ts`, `cn` and the registry's icon component are not used. The block is stored unchanged, with its provenance, in `frontend/third-party/shadcn-login-05/`; the page is `routes/LoginPage.tsx` and `features/auth/LoginForm.tsx`. |
| `signup-04` (shadcn registry, supplied by the owner, read in full on 2026-11-02) | **Adopted for the fields of the page where a new account chooses its password** | Kept: the fields; the page now shares the `login-02` frame with the sign-in page. Changed: no image column, no e-mail field, no second password field (decision 42), no social buttons, no terms notice, no "8 characters" rule (the server requires 15 and says why), every text from `texts.fr.ts`. Stored unchanged, with its provenance, in `frontend/third-party/shadcn-signup-04/`; the page is `routes/ChangePasswordPage.tsx` with `features/auth/ChangePasswordForm.tsx`. |

## Page blocks: Dashboardblocks (2026-12-05, issue #54)

Dashboardblocks is a catalogue of blocks for shadcn/ui, installed with the same tool as GodUI and built from our own
components. Its **free** blocks are MIT and may be used; its **Pro** blocks forbid a public repository and are never
used (`frontend/third-party/dashboardblocks/PROVENANCE.md`). Only the free registry `@dashboardblocks` is declared in
`components.json`.

A block comes with the screen that uses it. The blocks chosen for the screens of MVP 1, after a review of the 255 free
blocks:

| Screen | Blocks |
|---|---|
| Reviewer page | `forms-06` choice cards (the answer), `error-pages-05` (unusable link), `error-pages-03` without its technical details (error), `comments-03` (two columns on a computer) |
| Application frame | `app-shell-01` or `app-shell-04`, `command-menu-02`, `error-pages-01` |
| Set-up of a site | `forms-03` wizard, `forms-02` side sheet, `forms-05` multi-select, `settings-01` members, `checklist-01` |
| Sending a revision | `files-01` upload |
| Follow-up | `data-table-06`, `page-header-04`, `pipeline-03` (to handle), `progress-kpi-02`, `alerts-04`, `schedule-03`, `states-03`, `states-04` |
| Revision detail | `page-header-02`, `record-detail-02`, `activity-feed-02` (history) |

### Taken for the reviewer page (2026-12-05, issue #55)

Installed with `npx shadcn@4.23.1 add` (versions at least a week old) or, for a part of a larger file, copied by hand. Each
original is kept unchanged in `frontend/third-party/dashboardblocks/original/` (as `.tsx.txt`, so it is neither built nor
linted); each file in `src/components/dashboardblocks/` says in its header what it keeps and what it changes. The tool
added the `cn` package again: removed, as below.

| Part | From | Kept | Changed |
|---|---|---|---|
| `ChoiceCards` | `choice-cards`, through `forms-06` | Cards on native radio inputs in a real `radiogroup` (decision 50) | No badge (it brought `tag` and the English number format); 56 px cards (decision 24), 16 px text (decision 10); the chosen card is outlined and shows the focus ring |
| `useSimpleForm` | `forms` | The form state: checked on blur and on send, refusals shown at the field, focus on the first field in error (decision 38) | Only the hook is kept; typed for strict index checks |
| `CommentComposer` | `comments` | The text box with its bar (count, buttons), Control or Command and Enter to send, Escape to cancel | No mentions, avatars, threads or reactions; no form of its own, so the comment is sent with the answer; 16 px |
| `ErrorPageLayout` | `error-pages`, through `error-pages-05` and `error-pages-03` | The full-page frame | No duration helper (English). `error-pages-05` loses its sign-in links, `error-pages-03` its code, error ID, support and technical details (and so `shiki`) |
| `PageHeader`, `PageHeaderHeading` | `page-header` | The heading with a badge and a line of facts | No actions, tabs or menu; 16 px description |
| `StatusLabel` | `status-label` | A status as a coloured word | Colours of our theme (`success`, `warning`, `destructive`, `info`) instead of Tailwind's palette; 16 px |
| `Details`, `ValueChange`, `Announcements` | `details`, `value-change`, `announcements` | Facts joined by a dot screen readers skip; old then new value; messages read once | `ValueChange` takes its spoken words ("avant :", "maintenant :") from the page |
| `PropertyList`, `Property` | `record-detail` | A list of labelled values | Only these two (the rest brings the KPI parts); label above its value on a phone |
| `Skeleton`, `SkeletonText` | `block-state` | The loading placeholders | Only these two |

### Taken for the plan (2026-12-18, issue #56)

Same method: the originals are kept unchanged in `frontend/third-party/dashboardblocks/original/`.

| Part | From | Kept | Changed |
|---|---|---|---|
| `FileKindIcon` | `files` | The file icon on a muted square | Only its PDF kind, in Lucide; the dropzone, upload list and actions menu are left out |
| Two-column layout | `comments-03` | The document on one side, a fixed 22 rem column on the other | Only the grid; from 64 rem wide, the answer column stays in view while the plan scrolls |

Our own, built on shadcn `Dialog` and `react-pdf`: `PlanCard` (the phone card and its full-screen viewer, with an always
visible "Répondre"), `PlanViewer` (one page at a time, previous and next, zoom, Page up and Page down), `PdfPages` (the only
file that imports PDF.js, loaded on demand), `PlanUnavailable` (download and the device's own viewer). The plan is read once
into memory and not again, because each reading is written in the audit log.

Not taken: `resizable-split` (a new dependency for a handle the reviewer does not need), `panel-controls` and
`shortcut-button` (global keys that would clash with typing), `attempt`, the mentions, reactions and avatars of `comments`,
and `format` (English): sizes and dates go through our French formats.

Not taken: every Pro block (among them Approval Card); `states-01`, which brings the chart library `recharts` for a
loading state (the GodUI `Skeleton` does it); the technical details of `error-pages-03`, which bring the code
highlighter `shiki`; charts, billing, AI and maps, which match no screen.

## PDF viewer: react-pdf (2026-12-05, issue #54)

A phone does not show a PDF inside a page (one page on an iPhone, a download on Android), so the plan is drawn by
PDF.js, the engine of Firefox, through react-pdf.

| Package | Version | Licence | Published | Note |
|---|---|---|---|---|
| `react-pdf` | 11.1.0 | MIT (Wojciech Maj) | 2026-11-14 | `<Document>` and `<Page>` around PDF.js |
| `pdfjs-dist` | 6.5.438 | Apache-2.0 (Mozilla), no NOTICE file | 2026-11-01 | 136 kB gzipped, and 378 kB for its worker |
| `es-toolkit`, `merge-refs`, `make-cancellable-promise`, `make-event-props`, `tiny-invariant`, `warning`, `loose-envify` | | MIT | 2018 to 2026-11-14 | Small helpers of react-pdf |
| `@napi-rs/canvas` and its platform builds | 1.2.1 | MIT | 2026-11-25 | Optional, for PDF.js outside a browser (Node); not part of the interface |

Every licence text was read. The viewer is loaded on the reviewer's page only (`lazy` route), so the contractor's pages
do not carry it.

## Our own components

| Component | Where | What it does |
|---|---|---|
| FormAlert | `components/app/` | A problem with the form as a whole (wrong credentials, lock-out, server down): one quiet line above the button, read once (decision 38). Replaces the error summary |
| PasswordInput | `components/app/` | A password field with a show/hide control inside it (GodUI `InputGroup`); never blocks pasting; hides the browser's own reveal button |
| AuthLayout | `features/auth/` | The frame of the sign-in and password pages, phone first: logo and form alone on a phone, the brand panel across the top on a tablet, two columns from the block `login-02` on a computer (decision 25b) |
| BrandPanel | `features/auth/` | The blue panel of those pages: plan grid, the drawing, tagline, steps of a visa; decorative, enters once (decision 25b) |
| BlueprintSheet | `features/auth/` | The construction drawing of the panel, our own SVG: lines drawn one by one, the stamp, the paraphe; still with reduced motion |
| PasswordChecklist | `features/auth/` | Under a new password: a length bar and counter, the rules ticked off while typing, the count of rules met announced when it changes (decision 25c) |
| LoginForm | `features/auth/` | The sign-in form: checked when sent, nothing cleared, one request at a time |
| ChangePasswordForm | `features/auth/` | The mandatory first password change: no confirmation field (the password can be shown), the server says why a password is refused |
| Logo | `components/app/` | The logo, full or mark alone; colours from the theme, accessible name "Paraphe" unless decorative ([brand.md](brand.md)) |
| SkipLink | `components/app/` | First stop of the keyboard, leads past the header to the content |
| PageHeader | `components/app/` | Breadcrumb, the single `h1` of the page, and its actions |
| AppLayout, MainNav, MobileNav, UserMenu | `app/`, `features/shell/` | The shell: skip link, header, navigation, account menu with theme and sign-out, focus moved to the content on each page change |
| ReviewScreen | `features/review/` | The reviewer's one page (decision 56): the document and its revision, the plan to open, then the answer, as a form the first time and as the kept answer afterwards. Says the page is seen after the first real gesture only |
| AnswerForm | `features/review/` | The answer (`ChoiceCards`, most favourable first) and the comment (`CommentComposer`, count, nothing cut when pasted), sent together, once; nothing typed is lost when the network fails |
| RecordedAnswer | `features/review/` | The answer the server kept, with its date, left on screen (decision 46); the old and new answer after a change; takes the focus once sent |
| PlanErrorBoundary | `features/review/` | Around the one component that draws the PDF: when PDF.js throws while drawing (a file that is not a PDF), the plan is replaced by the download and the device viewer, and the page and its answer stay (decision 57) |
| LinkUnusable, PageUnavailable, ReviewLoading | `features/review/` | A refused link (decision 26), a page that could not be read with a retry, and the shape of the page while it loads |
| SessionWatcher | `features/auth/` | Keeps the session alive while the person works, warns two minutes before the end with a countdown, follows the other tabs |

Two things found by the checks of issue #57, worth knowing before reusing these parts:

- `Field` makes its direct `sr-only` children `w-auto`, so a hidden sentence is as wide as its text and scrolls the page sideways on a narrow screen. A hidden hint put directly in a `Field` carries `w-px!`.
- A unit test that replaces PDF.js by a stand-in cannot see what PDF.js does with a bad file. That is why the bad-file case is also an end-to-end test.

## What the command-line tool added that we did not keep

| Added by the tool | What we did | Why |
|---|---|---|
| `cn` package | Own `cn()` in `src/lib/utils.ts` (clsx and tailwind-merge) | An extra, recently repurposed dependency for two lines of code |
| `next-themes` | Own theme module in `src/lib/theme` | A Next.js library, and we already had a theme store |
| `@fontsource-variable/geist` and a Geist font rule | Removed | The interface font is Inter, self-hosted |
| `shadcn` package as a dependency | Its stylesheet is copied to `src/styles/shadcn-base.css` | The package brings a large toolchain, and 7 high audit findings (`braces`), to ship one CSS file |
| A block of colour variables overriding the theme | Removed | The colours come from the chosen theme only (see below) |
| `godui-theme` (GodUI's colours, font and shadows) | Not installed | The colours are Blue on Mist and the font is Inter |
| GodUI's CSS written into `index.css` | Moved, unchanged, to `src/styles/godui-motion.css` | One file per source |

A test (`src/dependency-policy.test.ts`) and a lint rule fail the build if one of these packages comes back.

## Adding a component

```
cd frontend
set npm_config_before=<seven days ago, ISO date>     # never install a version younger than a week
set npm_config_ignore_scripts=true
npx shadcn@<version> add <component>
npm run ui:normalize      # brings the file in line with the rules above
npm run format
npm run lint && npm test
```

Then read the generated file, apply the adoption grid, and add a row to the register above.
Anything with a text, a colour or a size written in it is adapted before it is used.

## Colour theme (2026-12-04)

The colours come from a published shadcn/ui theme, "Blue on Mist (cyan charts)" (shadcnpreset.com, MIT licence):

- `src/styles/theme.css`: the theme's `:root` and `.dark` blocks exactly as published, and the Tailwind names shadcn declares for them.
  The original is kept in `frontend/third-party/shadcnpreset-blue-on-mist/` with its provenance and licence.
- `src/styles/theme-overrides.css`: what the interface changes (field border, focus ring, main button in the dark theme, secondary text,
  each to reach its WCAG contrast) and the four state colours the theme does not have (`success`, `warning`, `danger`, `info`, each with
  a `-muted` background).

A test (`src/styles/theme.test.ts`) checks that `theme.css` still holds the published theme, and recomputes the contrast of 28 pairs per
theme from the CSS itself. A lint rule refuses a colour written in the code. To change a colour, change `theme-overrides.css` and say why.

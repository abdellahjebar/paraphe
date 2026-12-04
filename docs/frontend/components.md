# Interface components

Which components the interface is built from, where each one comes from, and what was changed.
The reasoning behind the choices is in [design-decisions.md](design-decisions.md) and
[ADR 0006](../architecture/adr/0006-web-interface.md).

## Principle

One base of primitives, and for each precise need one chosen building block. Never two complete component
libraries side by side.

| Need | Source |
|---|---|
| Primitives (button, field, dialog, menu, tabs...) | shadcn/ui, Base UI variant, copied into `frontend/src/components/ui/` |
| Blocks adapted from a third party | `frontend/src/components/blocks/`, with a provenance header |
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

Source for all rows: shadcn/ui `shadcn@4.21.4`, Base UI variant (`base-nova`), MIT. Added 2026-10-16.

| Component | Decision | Adapted | Note |
|---|---|---|---|
| Button | Adopted | Sizes (44 px by default, 36 px small, 48 px large), full-opacity focus ring | Decisions 15 and 24 |
| Input | Adopted | Height 44 px | Border uses `--input` (3:1) |
| Label | Adopted | Larger and bolder text | Lint rule requires `htmlFor` or nesting at every use |
| Field | Adopted | `FieldError` has the hidden "Erreur :" prefix, and no `role="alert"`: the summary at the top announces, a second alert would read everything twice | Decision 38 |
| Card | Adopted | none | |
| Alert | Adopted | none | Carries `role="alert"`: use it only for real warnings |
| Badge | Adopted | Height 24 px, text size | Generic; the status badge is our own component |
| Avatar | Adopted | none | |
| Separator | Adopted | none | |
| Skeleton | Adopted | none | Hide it from assistive technology when it is only decoration |
| Spinner | Adopted | none | Announce the busy state where it matters (decision 48) |
| Alert Dialog | Adopted (Base UI) | none | Used for the session warning: focus inside, returns to the page on close; Escape means "I am here" |
| Dropdown Menu | Adopted (Base UI) | Items 44 px high, text 16 px | Used for the account menu; every item reachable by keyboard |
| Sheet | Adopted (Base UI) | Close label from our texts | Navigation panel on a narrow screen |
| Breadcrumb | Adopted (Base UI) | Labels from our texts | Ready; used when pages of a site exist |
| Tooltip | Adopted (Base UI) | Text 14 px | Needs `TooltipProvider`, mounted in `AppLayout` |
| Sonner (toaster) | Adopted | Follows our theme module instead of a Next.js theme package | A toast is never the only confirmation (decision 46) |

## Blocks

| Block | Decision | Note |
|---|---|---|
| `login-05` (shadcn registry, supplied by the owner, read in full on 2026-11-02) | **Adopted for the sign-in page** | Kept: the layout, a centred narrow column (name, title, one line of help, fields, button). Changed: the password field is added, the social buttons, the "Sign up" link and the terms notice are removed, every text comes from `texts.fr.ts`, `cn` and the registry's icon component are not used. The block is stored unchanged, with its provenance, in `frontend/third-party/shadcn-login-05/`; the page is `routes/LoginPage.tsx` and `features/auth/LoginForm.tsx`. |
| `signup-04` (shadcn registry, supplied by the owner, read in full on 2026-11-02) | **Adopted for the page where a new account chooses its password** | Kept: the layout idea (one form centred on the page), shared with the sign-in page. Changed: no image column, no e-mail field, no second password field (decision 42), no social buttons, no terms notice, no "8 characters" rule (the server requires 15 and says why), every text from `texts.fr.ts`. Stored unchanged, with its provenance, in `frontend/third-party/shadcn-signup-04/`; the page is `routes/ChangePasswordPage.tsx` with `features/auth/ChangePasswordForm.tsx`. |

## Our own components

| Component | Where | What it does |
|---|---|---|
| ErrorSummary | `components/app/` | Lists what went wrong at the top of a form, takes the focus on each failed attempt, links to each field |
| PasswordInput | `components/app/` | A password field with a show/hide control; never blocks pasting |
| LoginForm | `features/auth/` | The sign-in form: checked when sent, nothing cleared, one request at a time |
| ChangePasswordForm | `features/auth/` | The mandatory first password change: no confirmation field (the password can be shown), the server says why a password is refused |
| SkipLink | `components/app/` | First stop of the keyboard, leads past the header to the content |
| PageHeader | `components/app/` | Breadcrumb, the single `h1` of the page, and its actions |
| AppLayout, MainNav, MobileNav, UserMenu | `app/`, `features/shell/` | The shell: skip link, header, navigation, account menu with theme and sign-out, focus moved to the content on each page change |
| SessionWatcher | `features/auth/` | Keeps the session alive while the person works, warns two minutes before the end with a countdown, follows the other tabs |

## What the command-line tool added that we did not keep

| Added by the tool | What we did | Why |
|---|---|---|
| `cn` package | Own `cn()` in `src/lib/utils.ts` (clsx and tailwind-merge) | An extra, recently repurposed dependency for two lines of code |
| `next-themes` | Own theme module in `src/lib/theme` | A Next.js library, and we already had a theme store |
| `@fontsource-variable/geist` and a Geist font rule | Removed | The interface font is Source Sans 3, self-hosted |
| `shadcn` package as a dependency | Its stylesheet is copied to `src/styles/shadcn-base.css` | The package brings a large toolchain, and 7 high audit findings (`braces`), to ship one CSS file |
| A block of colour variables overriding the theme | Removed | The colours come from the chosen theme only (see below) |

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

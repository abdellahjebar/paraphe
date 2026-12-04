# Provenance: GodUI, the interface components

|                  |                                                                                                                            |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Source           | https://godui.design, shadcn registry `https://godui.design/r/{name}.json`; code at https://github.com/LucasBassetti/godui |
| Repository state | `main` at `1f632a76a346f09dc9fe066969906c6f98763e1e` (last change 2026-10-03)                                              |
| Read on          | 2026-12-05                                                                                                                 |
| Licence          | MIT, Copyright (c) 2026 Lucas Bassetti; text in `LICENSE.md` (read in full from the repository)                            |
| Chosen by        | The owner of the project, after a review of component catalogues (issue #43)                                               |

## What GodUI is

Each GodUI component is the shadcn/ui component of the style **new-york-v4** (Radix primitives), registry snapshot of
2026-10-01, with motion added. The motion is CSS only: durations and spring easings written as CSS `linear()`, keyframes
that move with `transform` and `opacity` only, and a reduced-motion setting that removes scale and travel. No animation
library is installed.

## What is taken

Installed with the shadcn command-line tool (`npx shadcn@4.24.1 add @godui/<name>`), then brought in line with the
project by `npm run ui:normalize` and by hand where noted below.

| Item                                  | Where                                                                                                                                                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `godui-motion` (tokens and keyframes) | `src/styles/godui-motion.css`                                                                                                                                                                                                              |
| Hooks of the motion                   | `src/hooks/use-active-indicator.ts`, `use-animate-on-change.ts`, `use-flip-group.ts`, `use-merged-ref.ts`, `use-reveal.ts`                                                                                                                 |
| 22 components                         | `src/components/ui/`: alert-dialog, button, calendar, checkbox, collapsible, command, dialog, dropdown-menu, input, input-group, popover, progress, radio-group, select, sheet, sidebar, skeleton, sonner, switch, tabs, textarea, tooltip |

Not taken: `godui-theme` (it would replace the Blue on Mist colours and the Inter font), the components Paraphe has no
use for (accordion, carousel, context-menu, drawer, hover-card, input-otp, menubar, navigation-menu, slider, toggle,
toggle-group), `combobox` (built on Base UI, not Radix) and the animated "Lab" pieces of the site.

The other components (alert, avatar, badge, breadcrumb, card, field, label, separator, spinner) and the `use-mobile`
hook come from shadcn/ui itself, in the same style, new-york-v4, so that every screen has one drawing.

## What the project changes

| Where                                                   | Change                                                                                                        | Why                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `src/styles/godui-motion.css`                           | The CSS the tool wrote into `index.css`, moved to its own file unchanged                                      | One file per source, so the theme and the motion stay apart                                 |
| Every component (`ui:normalize`)                        | Focus ring `ring-ring/50` made `ring-ring`, whatever the variant (`focus-visible:`, `has-focus:`, `before:`)  | A ring at half opacity does not reach 3:1 against the page (WCAG 1.4.11)                    |
| `sonner.tsx`                                            | Theme from `src/lib/theme` instead of `next-themes`; toast edge `--input` instead of `--border`               | `next-themes` is a Next.js package; the edge keeps 3:1 against the page                     |
| `dialog.tsx`, `sheet.tsx`, `sidebar.tsx`, `command.tsx` | Close label, panel title and description, toggle label from `src/lib/texts.fr.ts`                             | No text written in a component                                                              |
| `sidebar.tsx`                                           | Indexed access checked; two lint exceptions with their reason (SVG namespace, shadcn's random skeleton width) | The project type-checks with `noUncheckedIndexedAccess`                                     |
| `input-group.tsx`                                       | A lint exception with its reason                                                                              | A click on the addon only moves the focus to the field, which the keyboard reaches directly |
| `eslint.config.js`                                      | Three React compiler rules off for four copied hooks                                                          | They write refs and measure the DOM on purpose, for the animations; kept as published       |

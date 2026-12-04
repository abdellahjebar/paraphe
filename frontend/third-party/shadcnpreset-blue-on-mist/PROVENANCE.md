# Provenance: shadcn/ui theme "Blue on Mist (cyan charts)"

|             |                                                                                                          |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| Source      | https://shadcnpreset.com/themes/blue-on-mist-cyan-charts, from preset `b1sAmEgbI`                        |
| Read on     | 2026-12-04                                                                                               |
| Licence     | MIT, Copyright (c) 2026 Morgan Feeney: https://github.com/morganfeeney/shadcnpreset/blob/main/LICENSE.md |
| Supplied by | The owner of the project, who chose this theme for the interface                                         |

`theme.css.txt` is **the theme exactly as the page publishes it** (its `:root` and `.dark` blocks), renamed `.txt` so
that it is not built. The interface uses a copy of it, unchanged, in `src/styles/theme.css`.

The theme changes colours and the corner radius only. The preset it comes from also sets a component style (Nova), a
font (Roboto) and an icon library (HugeIcons): none of them is taken here.

## What the interface changes, and why

Every change is in `src/styles/theme-overrides.css`, never in the copy of the theme, and is checked by
`src/styles/theme.test.ts`.

| Variable                     | In the theme           | In the interface        | Why                                                     |
| ---------------------------- | ---------------------- | ----------------------- | ------------------------------------------------------- |
| `--input` (light)            | 1.3:1 against the page | 3.2:1                   | The edge of a field must reach 3:1 (WCAG 1.4.11)        |
| `--input` (dark)             | 1.5:1 against the page | 3.5:1, 3.1:1 on a card  | Same rule                                               |
| `--ring` (light)             | grey, 2.6:1            | the primary blue, 6.8:1 | A focus indicator that can be seen (WCAG 2.4.7, 1.4.11) |
| `--ring` (dark)              | grey                   | 7.5:1                   | Same rule                                               |
| `--primary` (dark)           | 2.2:1 against the page | 3.8:1, white text 5.0:1 | The main button disappeared in the dark theme           |
| `--muted-foreground` (light) | 4.3:1 on `--muted`     | 4.6:1                   | Text must reach 4.5:1 (WCAG 1.4.3)                      |

The theme has no state colours (only `--destructive`). The interface adds four, taken from the Tailwind palette the
shadcn themes are built on: success (green), warning (amber), danger (red) and info (the Mist grey, for waiting and neutral states). Blue is kept for
actions only.

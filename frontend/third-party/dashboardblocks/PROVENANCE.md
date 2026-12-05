# Provenance: Dashboardblocks, the page blocks

|                  |                                                                                                                                                                |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source           | https://www.dashboardblocks.com, shadcn registry `https://www.dashboardblocks.com/r/{style}/{name}.json`; code at https://github.com/LGLabGreg/dashboardblocks |
| Repository state | `main` at `b490d3d60ba4df67ada2cfa2f9e82af32e3257cf` (last change 2026-12-03)                                                                                  |
| Read on          | 2026-12-05                                                                                                                                                     |
| Licence          | Free blocks: MIT, Copyright (c) 2025 dashboardblocks; text in `LICENSE.md` (read in full from the repository, at the commit above)                             |
| Chosen by        | The owner of the project, after a review of the 507 blocks (issue #54)                                                                                         |

## What Dashboardblocks is

Blocks for shadcn/ui: KPIs, tables, forms, error pages, app shells. Each block is copied into the project by the shadcn
command-line tool and built from the project's own components (button, card, field...), so it takes the project's style.
For the style `new-york` the registry serves the Radix UI build.

## The rule: free blocks only

Dashboardblocks has two kinds of blocks, under two licences:

| Kind                              | Registry               | Licence                                                                                                                                                                | In Paraphe |
| --------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Free (255 blocks on 2026-12-05)   | `@dashboardblocks`     | MIT                                                                                                                                                                    | Allowed    |
| Pro (252 blocks, paid All-Access) | `@dashboardblocks-pro` | Per named person; forbids putting the code "in a public repository [...] even inside an open-source app" (https://www.dashboardblocks.com/licence, updated 2026-10-21) | **Never**  |

Only `@dashboardblocks` is declared in `components.json`. A block is added with
`npx shadcn add @dashboardblocks/<name>`; before it is committed, its files are checked to come from that registry.

Other rules for every block taken:

| Rule                                        | Why                                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Icons: Lucide only                          | The project's icon library (`components.json`); the tool installs the block with it                                   |
| No chart library                            | `recharts` comes with the stat and chart blocks; a block that needs it for a loading state is not taken (`states-01`) |
| No code highlighter                         | `shiki` comes with the technical details of `error-pages-03`; that part is left out                                   |
| Texts in French, from `src/lib/texts.fr.ts` | No text written in a component                                                                                        |

## What is taken

Nothing yet: each block comes with the screen that uses it, so that no unused code is kept. The planned blocks are listed in
`docs/frontend/components.md`; this table is filled as they arrive.

| Block | Version | Where | What the project changes |
| ----- | ------- | ----- | ------------------------ |

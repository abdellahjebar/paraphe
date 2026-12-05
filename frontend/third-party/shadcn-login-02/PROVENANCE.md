# Provenance: shadcn/ui block `login-02`

| | |
|---|---|
| Source | The official shadcn/ui registry, item `@shadcn/login-02` ("A two column login page with a cover image"), style `new-york-v4` |
| Read with | `npx shadcn@4.24.1 view @shadcn/login-02` |
| Read on | 2026-12-05 |
| Licence | MIT (shadcn/ui) |
| Chosen by | The owner of the project, who wanted the sign-in page to have more life (issue #47); it replaces `login-05` |

The two files here are **the block exactly as the registry publishes it**, renamed `.txt` so that they are neither
compiled nor linted:

- `page.tsx.txt`: the page, two columns, the form on the left and an image on the right
- `login-form.tsx.txt`: the form

The frame that is used is `src/features/auth/AuthLayout.tsx`, for the sign-in page (`src/routes/LoginPage.tsx` with
`src/features/auth/LoginForm.tsx`) and the password page (`src/routes/ChangePasswordPage.tsx`).

## What is kept

The grid (`min-h-svh`, two columns from `lg`), the left column with the brand at the top and the form centred below
it, the image column on the right.

## What is changed, and why

| In the block | In Paraphe | Why |
|---|---|---|
| A placeholder image, hidden under `lg` | `BrandPanel`: the brand blue, a plan grid, the tagline and the steps of a visa; on a narrow screen a band above the form | The panel shows what Paraphe does; on a phone the brand stays visible without pushing the form down |
| The image darkened and greyed in the dark theme | The same blue in both themes | The colour of the logo does not change with the theme (`docs/frontend/brand.md`) |
| The name "Acme Inc." with a placeholder icon | `<Logo />` | The logo of the project |
| `max-w-xs` | `max-w-sm` | French labels and the error summary need the width |
| `import { cn } from "cn"` | Not used | The project has its own `cn()` in `@/lib/utils` and a test that refuses the other |
| English texts, "Forgot your password?" link, "Sign up" link | Texts from `src/lib/texts.fr.ts`; one sentence saying whom to ask | There is no public sign-up and no reset by e-mail: accounts are managed by an administrator |
| "Or continue with" and "Login with GitHub" | Removed | No social sign-in |

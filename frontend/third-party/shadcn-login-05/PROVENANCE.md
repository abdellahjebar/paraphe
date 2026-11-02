# Provenance: shadcn/ui block `login-05`

| | |
|---|---|
| Source | The official shadcn/ui registry, item `@shadcn/login-05` ("A simple email-only login page"), style `base-nova` |
| Read with | `npx shadcn@4.21.4 view @shadcn/login-05` |
| Read on | 2026-11-02 |
| Licence | MIT (shadcn/ui) |
| Supplied by | The owner of the project, who chose this block as the starting point of the sign-in page |

The two files here are **the block exactly as the registry publishes it**, renamed `.txt` so that they are neither compiled nor linted:

- `page.tsx.txt`: the page, a centred column
- `login-form.tsx.txt`: the form

They are kept to show what was supplied. The page that is used is `src/routes/LoginPage.tsx` with `src/features/auth/LoginForm.tsx`; the second commit that follows this one
shows, in its diff, what was kept of the layout and what was changed and why.

## What the original brings that the interface does not use

| In the block | Why it is not used |
|---|---|
| `import { cn } from "cn"` | A module the shadcn command-line tool adds; the project has its own `cn()` in `@/lib/utils` and a test that refuses the other |
| `IconPlaceholder`, from an internal path of the registry | Not available outside the registry |
| The name "Acme Inc.", English texts | All texts come from `src/lib/texts.fr.ts`, in the voice of the brand |
| "Don't have an account? Sign up" | There is no public sign-up: accounts are created by an administrator |
| An e-mail field only | Sign-in needs the password too |
| "Or", then "Continue with Apple" and "Continue with Google" | No social sign-in |
| "By clicking continue, you agree to our Terms of Service and Privacy Policy" | No such pages yet; to be added with the legal pages |

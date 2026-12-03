# Provenance: shadcn/ui block `signup-04`

| | |
|---|---|
| Source | The official shadcn/ui registry, item `@shadcn/signup-04` ("A signup page with form and image"), style `base-nova` |
| Read with | `npx shadcn@4.21.4 view @shadcn/signup-04` |
| Read on | 2026-11-02 |
| Licence | MIT (shadcn/ui) |
| Supplied by | The owner of the project, who chose this block as the starting point of the page where a new account chooses its password |

The two files here are **the block exactly as the registry publishes it**, renamed `.txt` so that they are neither compiled nor linted:

- `page.tsx.txt`: the page, a card centred on a muted background
- `signup-form.tsx.txt`: the form, a card in two columns (form and image)

The page that is used is `src/routes/ChangePasswordPage.tsx` with `src/features/auth/ChangePasswordForm.tsx`; the commit that follows this one shows, in its diff, what was kept and what was changed.

## What the block brings that the interface does not use

| In the block | Why it is not used |
|---|---|
| A second column with an image (`/placeholder.svg`) | The brand work decided on no illustration for now; one column, like the sign-in page |
| "Create your account", "Enter your email below..." | There is no public sign-up: the account already exists and only its password is chosen |
| E-mail field | The person is already known; the form asks for the temporary password and the new one |
| "Password" and "Confirm Password" | No confirmation field: the person can show what they typed (decision 42) |
| "Must be at least 8 characters long." | The server requires 15 and says why a password is refused |
| "Or continue with" and the Apple, Google and Meta buttons | No social sign-in |
| "Already have an account? Sign in" | Not relevant after sign-in |
| "By clicking continue, you agree to our Terms of Service and Privacy Policy" | No such pages yet |
| `import { cn } from "cn"` | The project has its own `cn()`; a test refuses the other |

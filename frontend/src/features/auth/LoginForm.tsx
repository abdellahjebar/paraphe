import { useEffect, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { FormAlert } from '@/components/app/FormAlert'
import { PasswordInput } from '@/components/app/PasswordInput'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { errorMessage } from '@/lib/messages.fr'
import { LOGIN } from '@/lib/texts.fr'
import { useLogin } from '@/features/auth/useLogin'
import type { SessionUser } from '@/features/auth/session'

const EMAIL_ID = 'login-email'
const PASSWORD_ID = 'login-password'
/** Something, an "@", something, a dot, something: enough to catch a slip; the server decides the rest. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface LoginFormProps {
  onSignedIn: (user: SessionUser) => void
}

type Problems = { email?: string; password?: string }

function check(email: string, password: string): Problems {
  const address = email.trim()
  return {
    email: address === '' ? LOGIN.emailRequired : EMAIL_SHAPE.test(address) ? undefined : LOGIN.emailInvalid,
    password: password === '' ? LOGIN.passwordRequired : undefined,
  }
}

/**
 * The sign-in form, laid out like the form of the shadcn block `login-02` (provenance in third-party/shadcn-login-02);
 * the logo is in the page frame (`AuthLayout`). Checked when sent; a field in error says why under itself and the
 * focus goes to the first one; once shown, a message goes away as soon as the field is right. What the server
 * refuses is one line above the button. Nothing typed is ever cleared (decisions 37 to 39).
 */
export function LoginForm({ onSignedIn }: LoginFormProps) {
  const login = useLogin()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [problems, setProblems] = useState<Problems>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    emailRef.current?.focus()
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    // One request at a time: a second click while the first is in flight changes nothing.
    if (login.isPending) return

    const found = check(email, password)
    setServerError(null)
    if (found.email || found.password) {
      // Render the messages first, so the field that takes the focus already reads its message.
      flushSync(() => setProblems(found))
      ;(found.email ? emailRef : passwordRef).current?.focus()
      return
    }
    setProblems({})

    try {
      const user = await login.mutateAsync({ email, password })
      onSignedIn(user)
    } catch (error) {
      setServerError(errorMessage(error))
      setAttempt((count) => count + 1)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="w-full">
      <FieldGroup className="gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-snug font-semibold md:text-[1.75rem]">{LOGIN.title}</h1>
          <FieldDescription>{LOGIN.description}</FieldDescription>
        </div>
        <Field>
          <FieldLabel htmlFor={EMAIL_ID}>{LOGIN.emailLabel}</FieldLabel>
          <Input
            ref={emailRef}
            id={EMAIL_ID}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (problems.email)
                setProblems((current) => ({ ...current, email: check(event.target.value, password).email }))
            }}
            aria-invalid={problems.email ? true : undefined}
            aria-describedby={problems.email ? `${EMAIL_ID}-error` : undefined}
            className="pointer-coarse:h-11"
          />
          {problems.email && <FieldError id={`${EMAIL_ID}-error`}>{problems.email}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor={PASSWORD_ID}>{LOGIN.passwordLabel}</FieldLabel>
          <PasswordInput
            ref={passwordRef}
            id={PASSWORD_ID}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (problems.password)
                setProblems((current) => ({
                  ...current,
                  password: check(email, event.target.value).password,
                }))
            }}
            aria-invalid={problems.password ? true : undefined}
            aria-describedby={problems.password ? `${PASSWORD_ID}-error` : undefined}
          />
          {problems.password && <FieldError id={`${PASSWORD_ID}-error`}>{problems.password}</FieldError>}
        </Field>
        {serverError && <FormAlert key={attempt}>{serverError}</FormAlert>}
        <Field>
          <Button type="submit" aria-disabled={login.isPending} className="pointer-coarse:h-11">
            {login.isPending ? (
              <>
                <Spinner aria-hidden="true" /> {LOGIN.submitting}
              </>
            ) : (
              LOGIN.submit
            )}
          </Button>
          <FieldDescription>{LOGIN.noAccount}</FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}

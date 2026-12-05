import { useEffect, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { FormAlert } from '@/components/app/FormAlert'
import { PasswordInput } from '@/components/app/PasswordInput'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { isApiError } from '@/lib/api/errors'
import { errorMessage } from '@/lib/messages.fr'
import { CHANGE_PASSWORD } from '@/lib/texts.fr'
import { PasswordChecklist } from '@/features/auth/PasswordChecklist'
import type { SessionUser } from '@/features/auth/session'
import { useChangePassword } from '@/features/auth/useChangePassword'

const CURRENT_ID = 'password-current'
const NEW_ID = 'password-new'
const RULES_ID = 'password-new-rules'

type FieldKey = 'current' | 'new'
type FieldProblems = Partial<Record<FieldKey, string>>

interface ChangePasswordFormProps {
  /** The address of the account, to check that the password does not contain its name. */
  email: string
  onChanged: (user: SessionUser) => void
}

/** Which field a refusal from the server is about, if any. The others are about the form as a whole. */
function fieldOfRefusal(error: unknown): FieldKey | null {
  if (!isApiError(error)) return null
  if (error.code === 'INVALID_CURRENT_PASSWORD') return 'current'
  if (error.code === 'WEAK_PASSWORD') return 'new'
  return null
}

/**
 * The first thing a new account must do. In the same frame as the sign-in page (`AuthLayout`), the fields from the
 * shadcn block `signup-04` (provenance in third-party/shadcn-signup-04) without its image, its social buttons and its
 * second password field. The rules are listed under the new password and ticked off while typing, as a guide only:
 * the server is the one authority and says why in its own words. There is no confirmation field: the person can show
 * what they typed (decision 42). Errors are shown at the field, and the focus goes to it (decisions 37 to 39).
 */
export function ChangePasswordForm({ email, onChanged }: ChangePasswordFormProps) {
  const change = useChangePassword()
  const currentRef = useRef<HTMLInputElement>(null)
  const newRef = useRef<HTMLInputElement>(null)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [problems, setProblems] = useState<FieldProblems>({})
  const [general, setGeneral] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    currentRef.current?.focus()
  }, [])

  /** Show the messages, then put the focus on the first field in error, which reads its message. */
  function show(found: FieldProblems) {
    flushSync(() => setProblems(found))
    if (found.current) currentRef.current?.focus()
    else if (found.new) newRef.current?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (change.isPending) return

    const missing: FieldProblems = {
      current: current === '' ? CHANGE_PASSWORD.currentRequired : undefined,
      new: next === '' ? CHANGE_PASSWORD.newRequired : undefined,
    }
    setGeneral(null)
    if (missing.current || missing.new) {
      show(missing)
      return
    }
    setProblems({})

    try {
      onChanged(await change.mutateAsync({ currentPassword: current, newPassword: next }))
    } catch (error) {
      const field = fieldOfRefusal(error)
      if (field) {
        show({ [field]: errorMessage(error) })
      } else {
        setGeneral(errorMessage(error))
        setAttempt((count) => count + 1)
      }
    }
  }

  return (
    <form noValidate onSubmit={submit} className="w-full">
      <FieldGroup className="gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted-foreground">{CHANGE_PASSWORD.eyebrow}</p>
          <h1 className="text-2xl leading-snug font-semibold md:text-[1.75rem]">{CHANGE_PASSWORD.title}</h1>
          <FieldDescription>{CHANGE_PASSWORD.description}</FieldDescription>
        </div>
        <Field>
          <FieldLabel htmlFor={CURRENT_ID}>{CHANGE_PASSWORD.currentLabel}</FieldLabel>
          <PasswordInput
            ref={currentRef}
            id={CURRENT_ID}
            name="current-password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => {
              setCurrent(event.target.value)
              if (problems.current && event.target.value !== '')
                setProblems((found) => ({ ...found, current: undefined }))
            }}
            aria-invalid={problems.current ? true : undefined}
            aria-describedby={problems.current ? `${CURRENT_ID}-error` : undefined}
          />
          {problems.current && <FieldError id={`${CURRENT_ID}-error`}>{problems.current}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor={NEW_ID}>{CHANGE_PASSWORD.newLabel}</FieldLabel>
          <PasswordInput
            ref={newRef}
            id={NEW_ID}
            name="new-password"
            autoComplete="new-password"
            value={next}
            onChange={(event) => {
              setNext(event.target.value)
              if (problems.new) setProblems((found) => ({ ...found, new: undefined }))
            }}
            aria-invalid={problems.new ? true : undefined}
            aria-describedby={
              problems.new ? `${NEW_ID}-error ${RULES_ID} ${NEW_ID}-hint` : `${RULES_ID} ${NEW_ID}-hint`
            }
          />
          {problems.new && <FieldError id={`${NEW_ID}-error`}>{problems.new}</FieldError>}
          <PasswordChecklist id={RULES_ID} password={next} email={email} />
          <FieldDescription id={`${NEW_ID}-hint`}>{CHANGE_PASSWORD.newHint}</FieldDescription>
        </Field>
        {general && <FormAlert key={attempt}>{general}</FormAlert>}
        <Field>
          <Button type="submit" aria-disabled={change.isPending} className="pointer-coarse:h-11">
            {change.isPending ? (
              <>
                <Spinner aria-hidden="true" /> {CHANGE_PASSWORD.submitting}
              </>
            ) : (
              CHANGE_PASSWORD.submit
            )}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

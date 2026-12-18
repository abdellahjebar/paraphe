/*
 * From Dashboardblocks `forms` (MIT, original in third-party/dashboardblocks/original). Kept: the form state hook,
 * which checks on blur and on submit, shows what the server refused at its field and moves the focus to the first
 * field in error (decision 38). Left out: the section, save bar, steps, side sheet, inline edit and e-mail check,
 * which no screen uses yet. Changed: typed for the project's strict index checks.
 */
import {
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  startTransition,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'

type FormValues = Record<string, string | number | boolean | readonly string[] | null>

type FormErrors<T extends FormValues> = Partial<Record<keyof T & string, string>>

type SubmitResult<T extends FormValues> = void | FormErrors<T>

interface UseSimpleFormOptions<T extends FormValues> {
  /** The saved values. When one changes, its field follows unless it has an unsaved change. */
  defaultValues: T
  onSubmit: (values: T) => SubmitResult<T> | Promise<SubmitResult<T>>
  validate?: (values: T) => FormErrors<T>
}

function focusFirstOf(ids: string[]) {
  const elements = ids.map((id) => document.getElementById(id)).filter((element) => element !== null)
  elements.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  elements[0]?.focus()
}

function hasErrors(errors: Record<string, string | undefined>) {
  return Object.values(errors).some(Boolean)
}

function sameValue(a: FormValues[string] | undefined, b: FormValues[string] | undefined) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item) => b.includes(item))
  }
  return a === b
}

function useSimpleForm<T extends FormValues>({ defaultValues, onSubmit, validate }: UseSimpleFormOptions<T>) {
  const formId = useId()
  const [values, setValues] = useState(defaultValues)
  const [savedValues, setSavedValues] = useState(defaultValues)
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState<FormErrors<T>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [refusedIds, setRefusedIds] = useState<string[] | null>(null)
  const focusedRefusal = useRef<string[] | null>(null)

  useEffect(() => {
    if (!refusedIds || refusedIds === focusedRefusal.current) return
    focusedRefusal.current = refusedIds
    focusFirstOf(refusedIds)
  }, [refusedIds])

  const names = Object.keys(defaultValues) as (keyof T & string)[]
  const [lastDefaults, setLastDefaults] = useState(defaultValues)
  const moved = names.filter((name) => !sameValue(defaultValues[name], lastDefaults[name]))
  if (moved.length) {
    setLastDefaults(defaultValues)
    setValues((current) => {
      const next = { ...current }
      for (const name of moved) {
        if (sameValue(current[name], savedValues[name])) next[name] = defaultValues[name]
      }
      return next
    })
    setSavedValues((current) => {
      const next = { ...current }
      for (const name of moved) next[name] = defaultValues[name]
      return next
    })
  }
  const clientErrors: FormErrors<T> = validate?.(values) ?? {}
  const errors: FormErrors<T> = {}
  for (const name of names) {
    const error = ((touched[name] || submitted) && clientErrors[name]) || serverErrors[name]
    if (error) errors[name] = error
  }
  const changedFields = names.filter((name) => !sameValue(values[name], savedValues[name]))
  const isDirty = changedFields.length > 0

  const getId = (name: keyof T & string) => `${formId}-${name}`

  function focusFirst(invalid: (keyof T & string)[]) {
    focusFirstOf(invalid.map(getId))
  }

  function setValue<K extends keyof T & string>(name: K, value: T[K]) {
    setValues((current) => ({ ...current, [name]: value }))
    setServerErrors((current) => ({ ...current, [name]: undefined }))
  }

  function validateFields(fields: (keyof T & string)[]) {
    flushSync(() =>
      setTouched((current) => ({
        ...current,
        ...Object.fromEntries(fields.map((name) => [name, true])),
      })),
    )
    const invalid = fields.filter((name) => clientErrors[name])
    focusFirst(invalid)
    return invalid.length === 0
  }

  function field(name: keyof T & string) {
    const id = getId(name)
    return {
      'aria-describedby': errors[name] ? `${id}-error` : undefined,
      'aria-invalid': errors[name] ? true : undefined,
      id,
      name,
      onBlur: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const next = event.relatedTarget
        if (
          !event.currentTarget.value.trim() ||
          (next instanceof HTMLButtonElement &&
            next.type === 'submit' &&
            next.form === event.currentTarget.form)
        )
          return
        setTouched((current) => ({ ...current, [name]: true }))
      },
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValue(name, event.target.value as T[typeof name]),
      value: String(values[name]),
    }
  }

  function select(name: keyof T & string) {
    const id = getId(name)
    return {
      'aria-describedby': errors[name] ? `${id}-error` : undefined,
      'aria-invalid': errors[name] ? true : undefined,
      id,
      name,
      onValueChange: (value: string) => setValue(name, value as T[typeof name]),
      value: String(values[name]),
    }
  }

  /**
   * For a field that holds a list, such as a multi-select. It's named by the element with the id
   * `${getId(name)}-label`.
   */
  function list(name: keyof T & string) {
    const id = getId(name)
    const value = values[name]
    return {
      'aria-describedby': errors[name] ? `${id}-error` : undefined,
      'aria-invalid': errors[name] ? true : undefined,
      'aria-labelledby': `${id}-label`,
      id,
      name,
      onValueChange: (next: string[]) => setValue(name, next as unknown as T[typeof name]),
      value: Array.isArray(value) ? value : [],
    }
  }

  /** For a number field: the value is a number, or `null` while the field is empty. */
  function number(name: keyof T & string) {
    const id = getId(name)
    const value = values[name]
    return {
      'aria-describedby': errors[name] ? `${id}-error` : undefined,
      'aria-invalid': errors[name] ? true : undefined,
      id,
      name,
      onValueChange: (next: number | null) => setValue(name, next as T[typeof name]),
      value: typeof value === 'number' ? value : null,
    }
  }

  function error(name: keyof T & string) {
    return { children: errors[name], id: `${getId(name)}-error` }
  }

  /**
   * Validates, then saves in one transition, so a page the save refreshes and
   * `onSaved`'s own updates show together. Resolves to `true` once saved;
   * rejects when `onSubmit` throws.
   */
  async function submit(event?: FormEvent<HTMLFormElement>, { onSaved }: { onSaved?: () => void } = {}) {
    event?.preventDefault()
    flushSync(() => setSubmitted(true))
    const invalid = names.filter((name) => clientErrors[name])
    if (invalid.length) {
      focusFirst(invalid)
      return false
    }
    setIsSubmitting(true)
    return new Promise<boolean>((resolve, reject) => {
      startTransition(async () => {
        try {
          const result = await onSubmit(values)
          if (result && hasErrors(result)) {
            startTransition(() => {
              setServerErrors(result)
              setRefusedIds(names.filter((name) => result[name]).map(getId))
            })
            resolve(false)
            return
          }
          startTransition(() => {
            setSavedValues(values)
            setSubmitted(false)
            setTouched({})
            onSaved?.()
          })
          resolve(true)
        } catch (error) {
          reject(error)
        } finally {
          startTransition(() => setIsSubmitting(false))
        }
      })
    })
  }

  function reset(next: T = savedValues) {
    setValues(next)
    setSavedValues(next)
    setTouched({})
    setSubmitted(false)
    setServerErrors({})
  }

  return {
    changedFields,
    error,
    errors,
    field,
    getId,
    isDirty,
    isSubmitting,
    list,
    number,
    reset,
    select,
    setValue,
    submit,
    validateFields,
    values,
  }
}

export { useSimpleForm }
export type { FormErrors, FormValues, SubmitResult, UseSimpleFormOptions }

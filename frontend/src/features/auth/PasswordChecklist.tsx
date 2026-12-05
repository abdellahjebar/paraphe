import { CheckIcon } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { CHANGE_PASSWORD } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'
import {
  checkPassword,
  PASSWORD_MIN_LENGTH,
  passwordLength,
  type PasswordRuleId,
} from '@/features/auth/passwordRules'

const RULES: readonly PasswordRuleId[] = ['length', 'variety', 'name']

interface PasswordChecklistProps {
  id: string
  password: string
  email: string
}

/**
 * The rules a new password must meet, ticked off while the person types (decision 25c). Always shown, not only while
 * the field has the focus: a rule that is hidden is a rule found out at the refusal. Built from GodUI pieces: the
 * `Progress` bar for the length, the tick of the `Checkbox` drawn the same way. No strength meter: the policy has no
 * rule on character classes (NIST SP 800-63B-4).
 */
export function PasswordChecklist({ id, password, email }: PasswordChecklistProps) {
  const checks = checkPassword(password, email)
  const length = passwordLength(password)
  const met = RULES.filter((rule) => checks[rule]).length

  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex items-center gap-3">
        <Progress
          value={(Math.min(length, PASSWORD_MIN_LENGTH) / PASSWORD_MIN_LENGTH) * 100}
          className="h-1.5"
        />
        <span
          data-testid="password-length"
          className={cn('text-sm tabular-nums', checks.length ? 'text-foreground' : 'text-muted-foreground')}
        >
          {checks.length
            ? CHANGE_PASSWORD.lengthDone(length)
            : CHANGE_PASSWORD.lengthCount(length, PASSWORD_MIN_LENGTH)}
        </span>
      </div>
      <ul id={id} aria-label={CHANGE_PASSWORD.rulesTitle} className="flex flex-col gap-2">
        {RULES.map((rule) => (
          <li
            key={rule}
            data-met={checks[rule] || undefined}
            className={cn(
              'flex items-start gap-2.5 text-sm transition-colors duration-(--godui-duration-base)',
              checks[rule] ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            <RuleMark met={checks[rule]} />
            <span>
              {CHANGE_PASSWORD.rules[rule]}
              <span className="sr-only">
                {checks[rule] ? CHANGE_PASSWORD.ruleMet : CHANGE_PASSWORD.ruleNotMet}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {/* Changes only when a rule is met or lost, so a screen reader hears it then, not at every key. */}
      <p className="sr-only" aria-live="polite">
        {password === '' ? '' : CHANGE_PASSWORD.rulesMet(met, RULES.length)}
      </p>
    </div>
  )
}

/** An empty ring, or a filled disc whose tick is drawn from left to right like the GodUI checkbox. */
function RuleMark({ met }: { met: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-(--godui-duration-base)',
        met ? 'animate-godui-pop border-primary bg-primary text-primary-foreground' : 'border-input',
      )}
    >
      {met && (
        <span className="flex animate-godui-checkbox-draw overflow-hidden">
          <span className="flex animate-godui-checkbox-ink">
            <CheckIcon className="size-3" strokeWidth={3} />
          </span>
        </span>
      )}
    </span>
  )
}

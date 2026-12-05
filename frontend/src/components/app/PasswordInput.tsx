import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState } from 'react'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { COMMON } from '@/lib/texts.fr'

type PasswordInputProps = Omit<React.ComponentProps<typeof InputGroupInput>, 'type'> & {
  /** Name of the button that shows or hides the password. */
  toggleLabel?: string
}

/**
 * A password field with a control to show what was typed (decision 42), the button inside the field (GodUI
 * `InputGroup`). Pasting and password managers are never blocked (WCAG 3.3.8): this is a plain input with a button
 * next to it.
 */
export function PasswordInput({ toggleLabel = COMMON.showPassword, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <InputGroup className="pointer-coarse:h-11">
      {/* Edge adds its own reveal button to a password field: one button is enough. */}
      <InputGroupInput
        {...props}
        type={visible ? 'text' : 'password'}
        className="[&::-ms-clear]:hidden [&::-ms-reveal]:hidden"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          className="pointer-coarse:size-10"
          aria-label={toggleLabel}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

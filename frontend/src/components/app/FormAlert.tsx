import { CircleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

interface FormAlertProps {
  children: React.ReactNode
  className?: string
}

/**
 * A problem with the form as a whole, said by the server (wrong credentials, lock-out, server down): one quiet line
 * above the button, read once by screen readers (decision 38). Give it a new `key` on each failed attempt so the
 * same message is read again. A problem with one field is shown at that field, not here.
 */
export function FormAlert({ children, className }: FormAlertProps) {
  return (
    <Alert
      variant="destructive"
      className={cn(
        'border-transparent bg-destructive/6 text-destructive *:data-[slot=alert-description]:text-foreground',
        className,
      )}
    >
      <CircleAlertIcon aria-hidden="true" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

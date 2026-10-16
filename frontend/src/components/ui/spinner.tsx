import { cn } from '@/lib/utils'
import { Loader2Icon } from 'lucide-react'
import { COMMON } from '@/lib/texts.fr'

function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label={COMMON.loading}
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  )
}

export { Spinner }

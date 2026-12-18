/*
 * From Dashboardblocks `files` (MIT, original in third-party/dashboardblocks/original): only `FileKindIcon`, and only
 * its PDF kind, because a plan is always a PDF. The rest (dropzone, upload list, actions menu) is left out. The icon
 * is Lucide, as in the original.
 */
import { FileTextIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const sizes = {
  lg: 'size-12 rounded-lg [&_svg]:size-6',
  md: 'size-10 rounded-md [&_svg]:size-5',
  sm: 'size-8 rounded-md [&_svg]:size-4',
}

interface FileKindIconProps extends ComponentProps<'span'> {
  /** @default 'md' */
  size?: keyof typeof sizes
}

export function FileKindIcon({ className, size = 'md', ...props }: FileKindIconProps) {
  return (
    <span
      aria-hidden
      data-slot="file-kind-icon"
      className={cn(
        'bg-muted text-muted-foreground flex shrink-0 items-center justify-center',
        sizes[size],
        className,
      )}
      {...props}
    >
      <FileTextIcon />
    </span>
  )
}

import { NavLink } from 'react-router'
import { HOME_PATH } from '@/features/auth/guards'
import { SHELL } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'

/** The pages reachable from everywhere. Pages of one site (follow-up, documents, set-up) arrive with the sites. */
const ITEMS = [{ to: HOME_PATH, label: SHELL.projects }] as const

interface MainNavProps {
  orientation?: 'horizontal' | 'vertical'
  /** Called when a link is followed, so a panel holding the menu can close. */
  onNavigate?: () => void
}

/** The links of the main navigation. The page one is on is marked with `aria-current` and with weight, not colour alone. */
export function MainNav({ orientation = 'horizontal', onNavigate }: MainNavProps) {
  return (
    <ul className={cn('flex gap-1', orientation === 'vertical' ? 'flex-col' : 'items-center')}>
      {ITEMS.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center rounded-md px-3 text-base text-foreground no-underline hover:bg-muted',
                isActive && 'font-semibold underline decoration-2 underline-offset-8',
              )
            }
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

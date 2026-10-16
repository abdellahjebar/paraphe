import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSessionUser } from '@/features/auth/guards'
import { useLogout } from '@/features/auth/useLogout'
import { isTheme, saveTheme } from '@/lib/theme/theme'
import { useThemeChoice } from '@/lib/theme/useTheme'
import { SESSION, SHELL } from '@/lib/texts.fr'

/** "Khawla Lafrid" gives "KL". */
export function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
  return letters.join('') || '?'
}

/**
 * The person's menu: who is signed in, the theme, and signing out. The name is shown, not only the address
 * (less personal data on screen). Everything is reachable by keyboard: arrows, Enter, Escape.
 */
export function UserMenu() {
  const user = useSessionUser()
  const theme = useThemeChoice()
  const logout = useLogout()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-11 gap-2 px-2"
            aria-label={`${SHELL.userMenu}, ${user.displayName}`}
          />
        }
      >
        <Avatar>
          <AvatarFallback>{initialsOf(user.displayName)}</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-40 truncate sm:inline">{user.displayName}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {SHELL.signedInAs} {user.email}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{SHELL.theme}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={(value) => isTheme(value) && saveTheme(value)}>
            <DropdownMenuRadioItem value="light">{SHELL.themeLight}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">{SHELL.themeDark}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">{SHELL.themeSystem}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout.mutate()}>{SESSION.signOut}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

import { MenuIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { MainNav } from '@/features/shell/MainNav'
import { SHELL } from '@/lib/texts.fr'

/** On a narrow screen the navigation is in a panel that opens from the left and closes when a link is followed. */
export function MobileNav() {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={SHELL.openMenu} className="md:hidden">
          <MenuIcon aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-4">
        <SheetHeader>
          <SheetTitle>{SHELL.menuTitle}</SheetTitle>
        </SheetHeader>
        <nav aria-label={SHELL.mainNavigation}>
          <MainNav orientation="vertical" onNavigate={() => setOpen(false)} />
        </nav>
      </SheetContent>
    </Sheet>
  )
}

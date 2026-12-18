import { FilePlus, LayoutDashboard, Menu, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Button, Container, IconButton, NavigationLink } from '@/components/ui'
import { cn } from '@/utils/cn'
import { dashboardNav, sectionNav } from './nav'
import { Logo } from './Logo'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const onDashboard = pathname === dashboardNav.to || pathname.startsWith(`${dashboardNav.to}/`)
  const menuId = useId()
  const menuRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
      }
    }

    const firstVisibleLink = [...(menuRef.current?.querySelectorAll('a') ?? [])].find(
      (link) => link.getClientRects().length > 0,
    )
    firstVisibleLink?.focus()

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  function closeMenu() {
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {sectionNav.map((item) => (
            <NavigationLink key={item.to} to={item.to}>
              {item.label}
            </NavigationLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button
            to={dashboardNav.to}
            variant="secondary"
            size="sm"
            aria-current={onDashboard ? 'page' : undefined}
            className={cn(
              'max-sm:hidden! shrink-0 whitespace-nowrap',
              onDashboard && 'border-accent! bg-accent-soft! text-accent! hover:bg-accent-soft! hover:text-accent!',
            )}
          >
            <LayoutDashboard aria-hidden="true" className="size-4" />
            {dashboardNav.label}
          </Button>
          <Button to="/create" size="sm" className="shrink-0 whitespace-nowrap">
            <FilePlus aria-hidden="true" className="size-4" />
            Create invoice
          </Button>
          <IconButton
            ref={menuButtonRef}
            label={open ? 'Close menu' : 'Open menu'}
            className="lg:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
          </IconButton>
        </div>
      </Container>
      <div ref={menuRef} id={menuId} className={open ? 'border-t border-line lg:hidden' : 'hidden'} hidden={!open}>
        <Container className="py-3">
          <nav aria-label="Mobile" className="grid">
            <NavigationLink
              to={dashboardNav.to}
              onClick={closeMenu}
              current={onDashboard}
              className="flex py-2 sm:hidden!"
            >
              {dashboardNav.label}
            </NavigationLink>
            {sectionNav.map((item) => (
              <NavigationLink
                key={item.to}
                to={item.to}
                onClick={closeMenu}
                className="flex py-2"
              >
                {item.label}
              </NavigationLink>
            ))}
          </nav>
        </Container>
      </div>
    </header>
  )
}

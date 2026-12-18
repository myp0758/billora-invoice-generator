import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

export function SiteShell() {
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      return
    }

    const id = hash.slice(1)
    document.getElementById(id)?.scrollIntoView()
  }, [hash])

  return (
    <div className="flex min-h-svh flex-col bg-paper text-ink">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}

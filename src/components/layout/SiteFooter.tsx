import { Container, NavigationLink } from '@/components/ui'
import { dashboardNav, sectionNav } from './nav'
import { Logo } from './Logo'

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <Container className="grid gap-10 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-6 text-ink-muted">
            Professional Invoices. Made Simple.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-medium text-ink">Product</h2>
          <ul className="mt-3 grid gap-2">
            {sectionNav.map((item) => (
              <li key={item.to}>
                <NavigationLink to={item.to}>{item.label}</NavigationLink>
              </li>
            ))}
            <li>
              <NavigationLink to={dashboardNav.to}>{dashboardNav.label}</NavigationLink>
            </li>
            <li>
              <NavigationLink to="/create">Create invoice</NavigationLink>
            </li>
          </ul>
        </div>
        <div id="privacy">
          <h2 className="text-sm font-medium text-ink">Privacy</h2>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            Invoice information stays in this browser. Billora does not create an account and does
            not upload invoices to a server. Clearing this site’s data removes the saved invoices.
            Download a JSON backup from the dashboard, and keep that file private because it
            contains business and client details. Browser storage is not encrypted.
          </p>
        </div>
      </Container>
      <Container className="border-t border-line py-5">
        <p className="text-sm text-ink-muted">© 2026 Billora</p>
      </Container>
    </footer>
  )
}

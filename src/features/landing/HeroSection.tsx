import { Badge, Button, Container } from '@/components/ui'
import { InvoicePreview } from '@/features/templates/InvoicePreview'

export function HeroSection() {
  return (
    <section className="relative overflow-hidden py-14 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(29,78,216,0.16),transparent_62%)]"
      />
      <Container className="relative grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div>
          <Badge>Free, with no account</Badge>
          <p className="mt-5 text-sm font-semibold tracking-wide text-accent">
            Professional Invoices. Made Simple.
          </p>
          <h1 className="mt-3 text-display text-ink">Create Professional Invoices in Minutes.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink-muted sm:text-lg">
            Create, customize, and download beautiful invoices for your business. Completely free,
            with no sign-up required.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button to="/create">Create Free Invoice</Button>
            <Button to="/dashboard" variant="secondary">
              View invoices
            </Button>
            <Button to="/#templates" variant="ghost">
              Explore Templates
            </Button>
          </div>
        </div>
        <figure className="min-w-0">
          <div className="overflow-hidden rounded-lg border border-line shadow-sheet">
            <InvoicePreview template="professional" />
          </div>
          <figcaption className="mt-3 text-sm text-ink-muted">
            Sample invoice in the Professional layout. The amounts are illustrative.
          </figcaption>
        </figure>
      </Container>
    </section>
  )
}

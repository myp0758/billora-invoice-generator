import { Button, Container } from '@/components/ui'

type InvoiceRouteStateProps = {
  title: string
  message: string
}

export function InvoiceRouteState({ title, message }: InvoiceRouteStateProps) {
  return (
    <section className="py-16 sm:py-24">
      <Container className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-ink">{title}</h1>
        <p className="mt-4 text-base leading-7 text-ink-muted">{message}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button to="/dashboard">Back to dashboard</Button>
          <Button to="/create" variant="secondary">
            Create invoice
          </Button>
        </div>
      </Container>
    </section>
  )
}

import { Container } from '@/components/ui'

export function RouteFallback() {
  return (
    <section className="py-16">
      <Container>
        <p role="status" className="text-sm text-ink-muted">
          Loading…
        </p>
      </Container>
    </section>
  )
}

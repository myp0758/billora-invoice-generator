import { Button, Container } from '@/components/ui'

export function NotFoundPage() {
  return (
    <section className="py-20 sm:py-28">
      <Container className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-[-0.04em] text-ink">This page is not available.</h1>
        <p className="mt-4 text-base leading-7 text-ink-muted">
          The address does not match a Billora page.
        </p>
        <div className="mt-8">
          <Button to="/">Back to home</Button>
        </div>
      </Container>
    </section>
  )
}

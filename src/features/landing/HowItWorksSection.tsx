import { Container, SectionHeading } from '@/components/ui'

const steps = [
  {
    number: '01',
    title: 'Enter business and client details.',
    body: 'Add your business, your client, and the invoice dates. The same details can be reused on the next invoice.',
  },
  {
    number: '02',
    title: 'Add services and calculate totals.',
    body: 'List the work, quantities, and prices. Billora totals each line, then the tax, discounts, and amount due.',
  },
  {
    number: '03',
    title: 'Download your professional invoice.',
    body: 'Review the layout you chose and download a PDF named for that invoice.',
  },
]

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-t border-line py-16 sm:py-24"
      aria-labelledby="how-title"
    >
      <Container>
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title="Three steps from a blank page to a finished invoice."
        />
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.number}>
              <p className="text-4xl font-semibold tracking-[-0.04em] text-accent">{step.number}</p>
              <h3 className="mt-3 text-lg font-medium text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}

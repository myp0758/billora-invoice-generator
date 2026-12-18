import { Calculator, Coins, Eye, FileDown, HardDrive, LayoutTemplate } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, Container, SectionHeading } from '@/components/ui'

const features: Array<{ title: string; body: string; icon: ReactNode }> = [
  {
    title: 'Professional invoice templates',
    body: 'Choose Minimal, Professional, or Modern. The layout changes. The invoice details stay the same.',
    icon: <LayoutTemplate aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Instant PDF downloads',
    body: 'Generate a PDF on your device from the invoice you wrote. No account is required to download it.',
    icon: <FileDown aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Live invoice preview',
    body: 'The document updates as you edit, so the page and the PDF show the same invoice.',
    icon: <Eye aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Automatic calculations',
    body: 'Line totals, discounts, tax, and the amount due are calculated for you.',
    icon: <Calculator aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Multiple currencies',
    body: 'Format amounts in USD, EUR, GBP, PKR, AED, SAR, CAD, or AUD. Rates are not converted.',
    icon: <Coins aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Local data storage',
    body: 'Invoices are saved in this browser. They are not uploaded to a Billora server.',
    icon: <HardDrive aria-hidden="true" className="size-5" />,
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 py-16 sm:py-24" aria-labelledby="features-title">
      <Container>
        <SectionHeading
          id="features-title"
          eyebrow="Features"
          title="Everything you need to send a clear invoice."
          description="A focused set of tools for writing, reviewing, and keeping an invoice. No dashboard noise."
        />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <li key={feature.title}>
              <Card className="h-full p-6">
                <span className="inline-flex size-10 items-center justify-center rounded-md bg-accent-soft text-accent">
                  {feature.icon}
                </span>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-ink">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{feature.body}</p>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

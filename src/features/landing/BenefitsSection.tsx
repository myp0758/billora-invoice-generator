import { FileDown, HardDrive, PenLine, UserRoundX, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { Container } from '@/components/ui'

const benefits: Array<{ title: string; detail: string; icon: ReactNode }> = [
  {
    title: 'No registration required',
    detail: 'Billora does not ask you to create an account.',
    icon: <UserRoundX aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Completely free',
    detail: 'No subscription and no payment step.',
    icon: <Wallet aria-hidden="true" className="size-5" />,
  },
  {
    title: 'PDF downloads',
    detail: 'A finished invoice downloads as a PDF from your browser.',
    icon: <FileDown aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Data stored locally',
    detail: 'Invoices stay in this browser and are not synced.',
    icon: <HardDrive aria-hidden="true" className="size-5" />,
  },
  {
    title: 'Simple invoice creation',
    detail: 'Business, client, and line items live on one page.',
    icon: <PenLine aria-hidden="true" className="size-5" />,
  },
]

export function BenefitsSection() {
  return (
    <section aria-label="Benefits" className="border-y border-line">
      <Container>
        <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-5">
          {benefits.map((benefit) => (
            <li key={benefit.title} className="flex gap-3 bg-surface px-5 py-5">
              <span className="mt-0.5 text-accent">{benefit.icon}</span>
              <span>
                <span className="block text-sm font-medium text-ink">{benefit.title}</span>
                <span className="mt-1 block text-sm leading-5 text-ink-muted">{benefit.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

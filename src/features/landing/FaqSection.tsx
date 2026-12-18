import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { Container, SectionHeading } from '@/components/ui'
import { cn } from '@/utils/cn'

const questions = [
  {
    id: 'free',
    question: 'Is Billora completely free?',
    answer:
      'Yes. There is no subscription, no trial limit, and no payment step.',
  },
  {
    id: 'account',
    question: 'Do I need to create an account?',
    answer: 'No. Billora does not ask you to register or sign in.',
  },
  {
    id: 'pdf',
    question: 'Can I download invoices as PDFs?',
    answer:
      'Yes. Open a saved invoice and download a PDF from your browser. The file is created on this device.',
  },
  {
    id: 'storage',
    question: 'Where is my invoice data stored?',
    answer:
      'In this browser, using IndexedDB. Invoices are not uploaded to a Billora server and they do not sync to your other devices. Clearing this site’s data removes them. Download a JSON backup from the dashboard and store it privately, because the file contains business and client details. Browser storage is not encrypted. A PDF is a separate copy you can send.',
  },
  {
    id: 'currency',
    question: 'Can I use different currencies?',
    answer:
      'Yes. Billora supports USD, EUR, GBP, PKR, AED, SAR, CAD, and AUD. The currency changes how amounts are displayed. Billora does not convert between currencies or look up exchange rates.',
  },
  {
    id: 'templates',
    question: 'Can I customize invoice templates?',
    answer:
      'You can choose Minimal, Professional, or Modern. The template changes the layout only. Your business details, client, and line items stay the same. The previews on this page use one sample invoice so you can compare the layouts.',
  },
] as const

export function FaqSection() {
  const firstQuestion = questions[0]
  const [openId, setOpenId] = useState<string | null>(firstQuestion ? firstQuestion.id : null)
  const baseId = useId()

  return (
    <section id="faq" className="scroll-mt-24 border-t border-line py-16 sm:py-24" aria-labelledby="faq-title">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <SectionHeading
          id="faq-title"
          eyebrow="FAQ"
          title="Questions, answered plainly."
        />
        <div className="border-t border-line">
          {questions.map((item) => {
            const open = openId === item.id
            const buttonId = `${baseId}-${item.id}-button`
            const panelId = `${baseId}-${item.id}-panel`

            return (
              <div key={item.id} className="border-b border-line">
                <button
                  type="button"
                  id={buttonId}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenId(open ? null : item.id)}
                >
                  <span className="font-medium text-ink">{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn('size-4 shrink-0 text-ink-muted transition-transform duration-150', open && 'rotate-180')}
                  />
                </button>
                <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open}>
                  <p className="pb-4 text-sm leading-6 text-ink-muted">{item.answer}</p>
                </div>
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

import { Card, Container, SectionHeading } from '@/components/ui'
import { InvoicePreview } from '@/features/templates/InvoicePreview'
import { TEMPLATE_IDS, TEMPLATES } from '@/types'

export function TemplateGallerySection() {
  return (
    <section id="templates" className="scroll-mt-24 border-t border-line py-16 sm:py-24" aria-labelledby="templates-title">
      <Container>
        <SectionHeading
          id="templates-title"
          eyebrow="Templates"
          title="Three layouts. One invoice."
          description="The previews below use the same sample invoice. Switching a template changes the presentation, not the business, client, or totals."
        />
        <ul className="mt-10 grid gap-6 lg:grid-cols-3">
          {TEMPLATE_IDS.map((id) => {
            const template = TEMPLATES[id]
            return (
              <li key={id}>
                <Card className="overflow-hidden">
                  <div className="border-b border-line">
                    <InvoicePreview template={id} density="compact" />
                  </div>
                  <div className="p-5">
                    <h3 className="text-xl font-semibold tracking-[-0.03em] text-ink">{template.name}</h3>
                    <p className="mt-1 text-sm leading-6 text-ink-muted">{template.description}</p>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}

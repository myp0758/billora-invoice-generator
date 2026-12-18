import { useEffect } from 'react'
import { Badge, Container } from '@/components/ui'
import { InvoiceBuilder } from './InvoiceBuilder'

export function CreateInvoicePage() {
  useEffect(() => {
    document.title = 'Create invoice — Billora'
  }, [])

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Draft</Badge>
            <Badge>Live preview</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
            Invoice editor
          </h1>
          <p className="mt-3 text-base leading-7 text-ink-muted">
            Enter business, client, and line item details. Totals update as you edit. Saving stores
            this invoice in this browser only. It is not uploaded to a Billora server, it does not
            sync to other devices, and clearing this site’s data removes it. Download a backup from
            the dashboard if you need a copy. Browser storage is not encrypted.
          </p>
        </div>
        <div className="mt-8">
          <InvoiceBuilder />
        </div>
      </Container>
    </section>
  )
}

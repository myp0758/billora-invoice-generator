import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Badge, Container } from '@/components/ui'
import { getInvoice, invoiceStoreMessage } from '@/services/db'
import type { Invoice } from '@/types'
import { InvoiceBuilder } from './InvoiceBuilder'
import { InvoiceRouteState } from './InvoiceRouteState'

export function EditInvoicePage() {
  const { invoiceId } = useParams()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [message, setMessage] = useState('Loading invoice…')

  useEffect(() => {
    document.title = 'Edit invoice — Billora'
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!invoiceId) {
        setStatus('missing')
        setMessage('This invoice address is incomplete.')
        return
      }

      try {
        const stored = await getInvoice(invoiceId)
        if (cancelled) {
          return
        }

        if (!stored) {
          setStatus('missing')
          setMessage('No saved invoice matches this address.')
          return
        }

        setInvoice(stored)
        setStatus('ready')
      } catch (error) {
        if (!cancelled) {
          setStatus('error')
          setMessage(invoiceStoreMessage(error, 'This invoice could not be opened for editing.'))
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [invoiceId])

  if (status === 'loading') {
    return (
      <section className="py-16">
        <Container>
          <p role="status">Loading invoice…</p>
        </Container>
      </section>
    )
  }

  if (status !== 'ready' || !invoice) {
    return (
      <InvoiceRouteState
        title={status === 'missing' ? 'Invoice not found' : 'Invoice could not be opened'}
        message={message}
      />
    )
  }

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Editing</Badge>
            <Badge>{invoice.number}</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
            Edit invoice
          </h1>
          <p className="mt-3 text-base leading-7 text-ink-muted">
            Changes update the saved invoice in this browser. The original creation time stays the
            same.
          </p>
        </div>
        <div className="mt-8">
          <InvoiceBuilder existing={invoice} />
        </div>
      </Container>
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Badge, Button, Container, Dialog } from '@/components/ui'
import { LiveInvoicePreview } from '@/features/templates/live/LiveInvoicePreview'
import { buildLiveInvoiceModel } from '@/features/templates/live/liveInvoiceModel'
import { calculateInvoice, formatInvoiceDate, formatMoney } from '@/lib/money'
import { deleteInvoice, getInvoice, invoiceStoreMessage, updateInvoiceStatus } from '@/services/db'
import { downloadInvoicePdf } from '@/services/pdf'
import type { Invoice } from '@/types'
import { invoiceToFormValues } from './form/invoiceToForm'
import { invoiceStatusLabel, isInvoiceOverdue, paidActionLabel, nextPaidStatus } from './invoiceStatus'
import { InvoiceRouteState } from './InvoiceRouteState'

export function InvoiceDetailPage() {
  const { invoiceId } = useParams()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [message, setMessage] = useState('Loading invoice…')
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionStatus, setActionStatus] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = invoice ? `${invoice.number} — Billora` : 'Invoice — Billora'
  }, [invoice])

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!invoiceId) {
        setLoadState('missing')
        setMessage('This invoice address is incomplete.')
        return
      }

      try {
        const stored = await getInvoice(invoiceId)
        if (cancelled) {
          return
        }

        if (!stored) {
          setLoadState('missing')
          setMessage('No saved invoice matches this address.')
          return
        }

        setInvoice(stored)
        setLoadState('ready')
      } catch (error) {
        if (!cancelled) {
          setLoadState('error')
          setMessage(invoiceStoreMessage(error, 'This invoice could not be loaded.'))
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [invoiceId])

  async function onDownload() {
    if (!invoice) {
      return
    }

    setBusy(true)
    setActionError(null)
    setActionStatus(null)

    try {
      const filename = await downloadInvoicePdf(invoice)
      setActionStatus(`Downloaded ${filename}.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The PDF could not be created.')
    } finally {
      setBusy(false)
    }
  }

  async function onTogglePaid() {
    if (!invoice) {
      return
    }

    const next = nextPaidStatus(invoice.status)
    if (!next) {
      return
    }

    setBusy(true)
    setActionError(null)
    setActionStatus(null)

    try {
      const updated = await updateInvoiceStatus(invoice.id, next, new Date().toISOString())
      setInvoice(updated)
      setActionStatus(updated.status === 'paid' ? 'Invoice marked as paid.' : 'Invoice marked as unpaid.')
    } catch (error) {
      setActionError(invoiceStoreMessage(error, 'The invoice status could not be updated.'))
    } finally {
      setBusy(false)
    }
  }

  async function onDelete() {
    if (!invoice) {
      return
    }

    setBusy(true)
    setActionError(null)

    try {
      await deleteInvoice(invoice.id)
      void navigate('/dashboard')
    } catch (error) {
      setActionError(invoiceStoreMessage(error, 'The invoice could not be deleted.'))
      setBusy(false)
    }
  }

  if (loadState === 'loading') {
    return (
      <section className="py-16">
        <Container>
          <p role="status">Loading invoice…</p>
        </Container>
      </section>
    )
  }

  if (loadState !== 'ready' || !invoice) {
    return (
      <InvoiceRouteState
        title={loadState === 'missing' ? 'Invoice not found' : 'Invoice could not be opened'}
        message={message}
      />
    )
  }

  const calculation = calculateInvoice({
    lineItems: invoice.lineItems,
    discount: invoice.discount,
  })
  const formValues = invoiceToFormValues(invoice)
  const preview = buildLiveInvoiceModel(
    formValues,
    calculation.ok
      ? { status: 'ready', result: calculation }
      : { status: 'invalid', message: calculation.issues[0]?.message ?? 'Totals cannot be calculated.' },
  )
  const overdue = isInvoiceOverdue(invoice)
  const paidLabel = paidActionLabel(invoice.status)

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <p className="text-sm">
          <Link to="/dashboard" className="font-medium text-accent">
            Back to dashboard
          </Link>
        </p>
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{invoiceStatusLabel(invoice.status)}</Badge>
              {overdue ? <Badge className="bg-danger/10 text-danger">Overdue</Badge> : null}
              <Badge>{invoice.currency}</Badge>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
              {invoice.number}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              {invoice.client.name} · Issued {formatInvoiceDate(invoice.issueDate)} · Due{' '}
              {formatInvoiceDate(invoice.dueDate)}
            </p>
            {calculation.ok ? (
              <p className="mt-2 text-lg font-semibold tabular-nums text-ink">
                {formatMoney(calculation.value.totalMinor, invoice.currency)}
              </p>
            ) : (
              <p className="mt-2 text-sm text-danger">{calculation.issues[0]?.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button to={`/invoices/${invoice.id}/edit`}>Edit invoice</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void onDownload()}>
              Download PDF
            </Button>
            {paidLabel ? (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => void onTogglePaid()}>
                {paidLabel}
              </Button>
            ) : null}
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          </div>
        </div>

        {actionError && !confirmDelete ? (
          <p role="alert" className="mt-4 rounded-md border border-danger/20 bg-surface px-4 py-3 text-sm text-danger">
            {actionError}
          </p>
        ) : null}
        {actionStatus ? (
          <p role="status" className="mt-4 rounded-md border border-line bg-accent-soft px-4 py-3 text-sm text-ink">
            {actionStatus}
          </p>
        ) : null}

        <Dialog
          open={confirmDelete}
          title={`Delete ${invoice.number}?`}
          busy={busy}
          onClose={() => {
            if (!busy) {
              setConfirmDelete(false)
            }
          }}
        >
          <p className="text-sm leading-6 text-ink">
            This removes the invoice from this browser only. The action is not finished until you confirm.
          </p>
          {actionError ? (
            <p role="alert" className="mt-3 text-sm text-danger">
              {actionError}
            </p>
          ) : null}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirmDelete(false)}>
              Keep invoice
            </Button>
            <Button type="button" disabled={busy} onClick={() => void onDelete()}>
              Confirm delete
            </Button>
          </div>
        </Dialog>

        <div className="mt-8 overflow-hidden rounded-lg border border-line bg-surface shadow-sheet">
          <LiveInvoicePreview model={preview} />
        </div>
      </Container>
    </section>
  )
}

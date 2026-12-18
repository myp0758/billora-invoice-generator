import { FilePlus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Badge, Button, Card, Container, Dialog, Input, Select } from '@/components/ui'
import { BackupPanel } from './BackupPanel'
import { formatInvoiceDate, formatMoney } from '@/lib/money'
import { todayIsoDate } from '@/schemas/isoDate'
import { deleteInvoice, invoiceStoreMessage, listInvoices, updateInvoiceStatus } from '@/services/db'
import { downloadInvoicePdf } from '@/services/pdf'
import type { Invoice } from '@/types'
import { invoiceStatusLabel, nextPaidStatus, paidActionLabel } from '@/features/invoices/invoiceStatus'
import {
  filterAndSortInvoices,
  summarizeInvoices,
  toInvoiceListItem,
  type CurrencyTotal,
  type InvoiceListItem,
  type InvoiceSortKey,
  type InvoiceStatusFilter,
} from './invoiceList'

function CurrencyAmounts({ amounts, empty }: { amounts: CurrencyTotal[]; empty: string }) {
  if (amounts.length === 0) {
    return <p className="mt-2 text-sm text-ink-muted">{empty}</p>
  }

  return (
    <ul className="mt-2 grid gap-1">
      {amounts.map((entry) => (
        <li key={entry.currency} className="text-sm font-medium tabular-nums text-ink">
          {formatMoney(entry.amountMinor, entry.currency)}
        </li>
      ))}
    </ul>
  )
}

function InvoiceActions({
  item,
  busy,
  onDownload,
  onTogglePaid,
  onAskDelete,
}: {
  item: InvoiceListItem
  busy: boolean
  onDownload: () => void
  onTogglePaid: () => void
  onAskDelete: () => void
}) {
  const paidLabel = paidActionLabel(item.invoice.status)

  return (
    <div className="flex flex-wrap gap-2">
      <Button to={`/invoices/${item.invoice.id}`} size="sm" variant="secondary">
        View
      </Button>
      <Button to={`/invoices/${item.invoice.id}/edit`} size="sm" variant="secondary">
        Edit
      </Button>
      <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={onDownload}>
        Download PDF
      </Button>
      {paidLabel ? (
        <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={onTogglePaid}>
          {paidLabel}
        </Button>
      ) : null}
      <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onAskDelete}>
        Delete
      </Button>
    </div>
  )
}

export function DashboardPage() {
  const [items, setItems] = useState<InvoiceListItem[]>([])
  const [corruptCount, setCorruptCount] = useState(0)
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<InvoiceStatusFilter>('all')
  const [sort, setSort] = useState<InvoiceSortKey>('issueDate-desc')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Dashboard — Billora'
  }, [])

  async function loadInvoices() {
    try {
      const result = await listInvoices()
      const today = todayIsoDate()
      setItems(result.invoices.map((invoice) => toInvoiceListItem(invoice, today)))
      setCorruptCount(result.corruptCount)
      setLoadState('ready')
    } catch (error) {
      setLoadState('error')
      setLoadError(invoiceStoreMessage(error, 'Saved invoices could not be loaded from this browser.'))
    }
  }

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const result = await listInvoices()
        if (cancelled) {
          return
        }

        const today = todayIsoDate()
        setItems(result.invoices.map((invoice) => toInvoiceListItem(invoice, today)))
        setCorruptCount(result.corruptCount)
        setLoadState('ready')
      } catch (error) {
        if (!cancelled) {
          setLoadState('error')
          setLoadError(invoiceStoreMessage(error, 'Saved invoices could not be loaded from this browser.'))
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [])

  const pendingDelete = items.find((item) => item.invoice.id === confirmDeleteId)?.invoice ?? null
  const summary = useMemo(() => summarizeInvoices(items), [items])
  const visible = useMemo(
    () => filterAndSortInvoices(items, query, filter, sort),
    [items, query, filter, sort],
  )

  function replaceInvoice(invoice: Invoice) {
    const today = todayIsoDate()
    setItems((current) =>
      current.map((item) => (item.invoice.id === invoice.id ? toInvoiceListItem(invoice, today) : item)),
    )
  }

  async function onDownload(invoice: Invoice) {
    setBusyId(invoice.id)
    setActionError(null)
    setFeedback(null)

    try {
      const filename = await downloadInvoicePdf(invoice)
      setFeedback(`Downloaded ${filename}.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The PDF could not be created.')
    } finally {
      setBusyId(null)
    }
  }

  async function onTogglePaid(invoice: Invoice) {
    const next = nextPaidStatus(invoice.status)
    if (!next) {
      return
    }

    setBusyId(invoice.id)
    setActionError(null)
    setFeedback(null)

    try {
      const updated = await updateInvoiceStatus(invoice.id, next, new Date().toISOString())
      replaceInvoice(updated)
      setFeedback(updated.status === 'paid' ? `${updated.number} marked as paid.` : `${updated.number} marked as unpaid.`)
    } catch (error) {
      setActionError(invoiceStoreMessage(error, 'The invoice status could not be updated.'))
    } finally {
      setBusyId(null)
    }
  }

  async function onDelete(invoice: Invoice) {
    setBusyId(invoice.id)
    setActionError(null)
    setFeedback(null)

    try {
      await deleteInvoice(invoice.id)
      setItems((current) => current.filter((item) => item.invoice.id !== invoice.id))
      setConfirmDeleteId(null)
      setFeedback(`${invoice.number} was deleted.`)
    } catch (error) {
      setActionError(invoiceStoreMessage(error, 'The invoice could not be deleted.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">Dashboard</h1>
        <div className="mt-3 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 max-w-2xl text-base leading-7 text-ink-muted">
            Invoices stay in this browser. They are not synced to a cloud account. Download a
            backup or a PDF if you need a copy outside this device.
          </p>
          <Button to="/create" className="shrink-0 whitespace-nowrap">
            <FilePlus aria-hidden="true" className="size-4" />
            Create invoice
          </Button>
        </div>

        <BackupPanel
          disabled={loadState === 'loading'}
          onImported={() => {
            setFeedback(null)
            setActionError(null)
            void loadInvoices()
          }}
        />

        {loadState === 'loading' ? (
          <p role="status" className="mt-8 text-sm text-ink-muted">
            Loading saved invoices…
          </p>
        ) : null}

        {loadState === 'error' ? (
          <p role="alert" className="mt-8 rounded-md border border-danger/20 bg-surface px-4 py-3 text-sm text-danger">
            {loadError}
          </p>
        ) : null}

        {loadState === 'ready' ? (
          <>
            {corruptCount > 0 ? (
              <p role="alert" className="mt-6 rounded-md border border-danger/20 bg-surface px-4 py-3 text-sm text-danger">
                {corruptCount === 1
                  ? 'One saved record could not be read and was left unchanged.'
                  : `${corruptCount} saved records could not be read and were left unchanged.`}
              </p>
            ) : null}

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Card className="p-5">
                <p className="text-sm text-ink-muted">Total invoices</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{summary.total}</p>
              </Card>
              <Card className="p-5">
                <p className="text-sm text-ink-muted">Drafts</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{summary.draft}</p>
              </Card>
              <Card className="p-5">
                <p className="text-sm text-ink-muted">Unpaid</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{summary.unpaid}</p>
                <p className="mt-1 text-sm text-ink-muted">{summary.overdue} overdue</p>
              </Card>
              <Card className="p-5">
                <p className="text-sm text-ink-muted">Paid</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{summary.paid}</p>
              </Card>
              <Card className="p-5">
                <p className="text-sm text-ink-muted">Outstanding</p>
                <CurrencyAmounts amounts={summary.outstanding} empty="No unpaid amounts." />
              </Card>
              <Card className="p-5">
                <p className="text-sm text-ink-muted">Paid amount</p>
                <CurrencyAmounts amounts={summary.paidAmounts} empty="No paid amounts." />
              </Card>
            </div>

            {feedback ? (
              <p role="status" className="mt-6 rounded-md border border-line bg-accent-soft px-4 py-3 text-sm text-ink">
                {feedback}
              </p>
            ) : null}
            {actionError && pendingDelete === null ? (
              <p role="alert" className="mt-6 rounded-md border border-danger/20 bg-surface px-4 py-3 text-sm text-danger">
                {actionError}
              </p>
            ) : null}

            {items.length === 0 ? (
              <Card className="mt-8 p-6">
                <h2 className="text-lg font-semibold text-ink">No invoices yet</h2>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                  Create an invoice and save it. It will appear here on this device.
                </p>
                <div className="mt-4">
                  <Button to="/create" className="whitespace-nowrap">
                    <FilePlus aria-hidden="true" className="size-4" />
                    Create invoice
                  </Button>
                </div>
              </Card>
            ) : (
              <>
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  <Input
                    label="Search invoices"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Invoice number or client"
                  />
                  <Select
                    label="Status"
                    value={filter}
                    onChange={(event) => {
                      const value = event.target.value
                      if (
                        value === 'all' ||
                        value === 'draft' ||
                        value === 'unpaid' ||
                        value === 'paid' ||
                        value === 'overdue'
                      ) {
                        setFilter(value)
                      }
                    }}
                  >
                    <option value="all">All statuses</option>
                    <option value="draft">Draft</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="paid">Paid</option>
                    <option value="overdue">Overdue</option>
                  </Select>
                  <Select
                    label="Sort"
                    value={sort}
                    onChange={(event) => {
                      const value = event.target.value
                      if (
                        value === 'issueDate-desc' ||
                        value === 'issueDate-asc' ||
                        value === 'dueDate-desc' ||
                        value === 'dueDate-asc' ||
                        value === 'amount-desc' ||
                        value === 'amount-asc'
                      ) {
                        setSort(value)
                      }
                    }}
                  >
                    <option value="issueDate-desc">Issue date, newest</option>
                    <option value="issueDate-asc">Issue date, oldest</option>
                    <option value="dueDate-desc">Due date, newest</option>
                    <option value="dueDate-asc">Due date, oldest</option>
                    <option value="amount-desc">Amount, high to low</option>
                    <option value="amount-asc">Amount, low to high</option>
                  </Select>
                </div>
                <p className="mt-2 text-sm text-ink-muted">
                  Amount sorting groups invoices by currency. Billora does not convert currencies.
                </p>

                {visible.length === 0 ? (
                  <Card className="mt-6 p-6">
                    <h2 className="text-lg font-semibold text-ink">No matching invoices</h2>
                    <p className="mt-2 text-sm text-ink-muted">Try a different search or status filter.</p>
                  </Card>
                ) : (
                  <>
                    <div className="mt-6 hidden overflow-x-auto lg:block">
                      <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                        <caption className="sr-only">Saved invoices</caption>
                        <thead>
                          <tr className="border-b border-line text-ink-muted">
                            <th scope="col" className="py-3 pr-3 font-medium">Number</th>
                            <th scope="col" className="py-3 pr-3 font-medium">Client</th>
                            <th scope="col" className="py-3 pr-3 font-medium">Issued</th>
                            <th scope="col" className="py-3 pr-3 font-medium">Due</th>
                            <th scope="col" className="py-3 pr-3 font-medium">Total</th>
                            <th scope="col" className="py-3 pr-3 font-medium">Status</th>
                            <th scope="col" className="py-3 font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visible.map((item) => (
                            <tr key={item.invoice.id} className="border-b border-line align-top">
                              <td className="py-3 pr-3 font-medium">
                                <Link to={`/invoices/${item.invoice.id}`} className="text-accent">
                                  {item.invoice.number}
                                </Link>
                              </td>
                              <td className="py-3 pr-3">{item.invoice.client.name}</td>
                              <td className="py-3 pr-3">{formatInvoiceDate(item.invoice.issueDate)}</td>
                              <td className="py-3 pr-3">{formatInvoiceDate(item.invoice.dueDate)}</td>
                              <td className="py-3 pr-3 tabular-nums">
                                {item.totalMinor === null
                                  ? item.calculationError
                                  : `${item.invoice.currency} ${formatMoney(item.totalMinor, item.invoice.currency)}`}
                              </td>
                              <td className="py-3 pr-3">
                                <div className="flex flex-wrap gap-1">
                                  <Badge>{invoiceStatusLabel(item.invoice.status)}</Badge>
                                  {item.overdue ? <Badge className="bg-danger/10 text-danger">Overdue</Badge> : null}
                                </div>
                              </td>
                              <td className="py-3">
                                <InvoiceActions
                                  item={item}
                                  busy={busyId === item.invoice.id}
                                  onDownload={() => void onDownload(item.invoice)}
                                  onTogglePaid={() => void onTogglePaid(item.invoice)}
                                  onAskDelete={() => setConfirmDeleteId(item.invoice.id)}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-6 grid gap-4 lg:hidden">
                      {visible.map((item) => (
                        <Card key={item.invoice.id} className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Link to={`/invoices/${item.invoice.id}`} className="font-medium text-accent">
                                {item.invoice.number}
                              </Link>
                              <p className="mt-1 text-sm text-ink">{item.invoice.client.name}</p>
                            </div>
                            <div className="flex flex-wrap justify-end gap-1">
                              <Badge>{invoiceStatusLabel(item.invoice.status)}</Badge>
                              {item.overdue ? <Badge className="bg-danger/10 text-danger">Overdue</Badge> : null}
                            </div>
                          </div>
                          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <dt className="text-ink-muted">Issued</dt>
                              <dd>{formatInvoiceDate(item.invoice.issueDate)}</dd>
                            </div>
                            <div>
                              <dt className="text-ink-muted">Due</dt>
                              <dd>{formatInvoiceDate(item.invoice.dueDate)}</dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="text-ink-muted">Total</dt>
                              <dd className="tabular-nums">
                                {item.totalMinor === null
                                  ? item.calculationError
                                  : `${item.invoice.currency} ${formatMoney(item.totalMinor, item.invoice.currency)}`}
                              </dd>
                            </div>
                          </dl>
                          <div className="mt-4">
                            <InvoiceActions
                              item={item}
                              busy={busyId === item.invoice.id}
                              onDownload={() => void onDownload(item.invoice)}
                              onTogglePaid={() => void onTogglePaid(item.invoice)}
                              onAskDelete={() => setConfirmDeleteId(item.invoice.id)}
                            />
                          </div>
                        </Card>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        ) : null}
      </Container>
      <Dialog
        open={pendingDelete !== null}
        title={pendingDelete ? `Delete ${pendingDelete.number}?` : 'Delete invoice?'}
        busy={busyId !== null}
        onClose={() => {
          if (busyId === null) {
            setConfirmDeleteId(null)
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
          <Button
            type="button"
            variant="secondary"
            disabled={busyId !== null}
            onClick={() => setConfirmDeleteId(null)}
          >
            Keep invoice
          </Button>
          <Button
            type="button"
            disabled={busyId !== null || !pendingDelete}
            onClick={() => {
              if (pendingDelete) {
                void onDelete(pendingDelete)
              }
            }}
          >
            Confirm delete
          </Button>
        </div>
      </Dialog>
    </section>
  )
}

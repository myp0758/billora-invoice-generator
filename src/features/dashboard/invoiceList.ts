import { calculateInvoice } from '@/lib/money'
import type { CurrencyCode, Invoice, InvoiceStatus } from '@/types'
import { isInvoiceOverdue } from '@/features/invoices/invoiceStatus'

export type InvoiceListItem = {
  invoice: Invoice
  totalMinor: number | null
  calculationError: string | null
  overdue: boolean
}

export type InvoiceStatusFilter = 'all' | InvoiceStatus | 'overdue'

export type InvoiceSortKey = 'issueDate-desc' | 'issueDate-asc' | 'dueDate-desc' | 'dueDate-asc' | 'amount-desc' | 'amount-asc'

export type CurrencyTotal = {
  currency: CurrencyCode
  amountMinor: number
}

export type DashboardSummary = {
  total: number
  draft: number
  unpaid: number
  paid: number
  overdue: number
  outstanding: CurrencyTotal[]
  paidAmounts: CurrencyTotal[]
}

export function toInvoiceListItem(invoice: Invoice, today: string): InvoiceListItem {
  const result = calculateInvoice({
    lineItems: invoice.lineItems,
    discount: invoice.discount,
  })

  return {
    invoice,
    totalMinor: result.ok ? result.value.totalMinor : null,
    calculationError: result.ok ? null : (result.issues[0]?.message ?? 'Totals cannot be calculated.'),
    overdue: isInvoiceOverdue(invoice, today),
  }
}

function addCurrencyTotal(totals: Map<CurrencyCode, number>, currency: CurrencyCode, amountMinor: number): void {
  totals.set(currency, (totals.get(currency) ?? 0) + amountMinor)
}

function sortedCurrencyTotals(totals: Map<CurrencyCode, number>): CurrencyTotal[] {
  return [...totals.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, amountMinor]) => ({ currency, amountMinor }))
}

export function summarizeInvoices(items: InvoiceListItem[]): DashboardSummary {
  const outstanding = new Map<CurrencyCode, number>()
  const paidAmounts = new Map<CurrencyCode, number>()
  let draft = 0
  let unpaid = 0
  let paid = 0
  let overdue = 0

  for (const item of items) {
    if (item.invoice.status === 'draft') {
      draft += 1
    } else if (item.invoice.status === 'unpaid') {
      unpaid += 1
      if (item.totalMinor !== null) {
        addCurrencyTotal(outstanding, item.invoice.currency, item.totalMinor)
      }
    } else {
      paid += 1
      if (item.totalMinor !== null) {
        addCurrencyTotal(paidAmounts, item.invoice.currency, item.totalMinor)
      }
    }

    if (item.overdue) {
      overdue += 1
    }
  }

  return {
    total: items.length,
    draft,
    unpaid,
    paid,
    overdue,
    outstanding: sortedCurrencyTotals(outstanding),
    paidAmounts: sortedCurrencyTotals(paidAmounts),
  }
}

function matchesSearch(item: InvoiceListItem, query: string): boolean {
  if (query === '') {
    return true
  }

  const haystack = `${item.invoice.number} ${item.invoice.client.name}`.toLowerCase()
  return haystack.includes(query)
}

function matchesFilter(item: InvoiceListItem, filter: InvoiceStatusFilter): boolean {
  if (filter === 'all') {
    return true
  }

  if (filter === 'overdue') {
    return item.overdue
  }

  return item.invoice.status === filter
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right)
}

export function filterAndSortInvoices(
  items: InvoiceListItem[],
  query: string,
  filter: InvoiceStatusFilter,
  sort: InvoiceSortKey,
): InvoiceListItem[] {
  const normalizedQuery = query.trim().toLowerCase()
  const visible = items.filter((item) => matchesSearch(item, normalizedQuery) && matchesFilter(item, filter))

  return [...visible].sort((left, right) => {
    if (sort === 'issueDate-asc') {
      return compareText(left.invoice.issueDate, right.invoice.issueDate)
    }

    if (sort === 'issueDate-desc') {
      return compareText(right.invoice.issueDate, left.invoice.issueDate)
    }

    if (sort === 'dueDate-asc') {
      return compareText(left.invoice.dueDate, right.invoice.dueDate)
    }

    if (sort === 'dueDate-desc') {
      return compareText(right.invoice.dueDate, left.invoice.dueDate)
    }

    const currencyOrder = compareText(left.invoice.currency, right.invoice.currency)
    if (currencyOrder !== 0) {
      return currencyOrder
    }

    const leftAmount = left.totalMinor ?? -1
    const rightAmount = right.totalMinor ?? -1
    return sort === 'amount-asc' ? leftAmount - rightAmount : rightAmount - leftAmount
  })
}

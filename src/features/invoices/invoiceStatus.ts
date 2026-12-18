import { todayIsoDate } from '@/schemas/isoDate'
import type { Invoice, InvoiceStatus } from '@/types'

/** Overdue is derived. It is never stored on the invoice. */
export function isInvoiceOverdue(invoice: Invoice, today = todayIsoDate()): boolean {
  return invoice.status === 'unpaid' && invoice.dueDate < today
}

export function invoiceStatusLabel(status: InvoiceStatus): string {
  if (status === 'draft') {
    return 'Draft'
  }

  if (status === 'paid') {
    return 'Paid'
  }

  return 'Unpaid'
}

export function nextPaidStatus(status: InvoiceStatus): InvoiceStatus | null {
  if (status === 'paid') {
    return 'unpaid'
  }

  if (status === 'unpaid' || status === 'draft') {
    return 'paid'
  }

  return null
}

export function paidActionLabel(status: InvoiceStatus): string | null {
  const next = nextPaidStatus(status)

  if (next === 'paid') {
    return 'Mark paid'
  }

  if (next === 'unpaid') {
    return 'Mark unpaid'
  }

  return null
}

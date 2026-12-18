import type { Invoice, InvoiceStatus } from '@/types'
import { STORE_INVOICES } from './constants.ts'
import { InvoiceStoreError, toInvoiceStoreError } from './errors.ts'
import { openBilloraDb } from './open.ts'
import { parseStoredInvoice } from './parseInvoice.ts'

export type InvoiceListResult = {
  invoices: Invoice[]
  corruptCount: number
}

function requireInvoice(invoice: Invoice): Invoice {
  const parsed = parseStoredInvoice(invoice)

  if (!parsed) {
    throw new InvoiceStoreError('corrupt', 'This invoice is missing required fields and was not saved.')
  }

  return parsed
}

function readStoredInvoice(value: unknown, id: string): Invoice {
  const parsed = parseStoredInvoice(value)

  if (!parsed) {
    throw new InvoiceStoreError(
      'corrupt',
      `Invoice ${id} could not be read because the stored record is incomplete.`,
    )
  }

  return parsed
}

export async function listInvoices(): Promise<InvoiceListResult> {
  try {
    const db = await openBilloraDb()
    const records = await db.getAll(STORE_INVOICES)
    const invoices: Invoice[] = []
    let corruptCount = 0

    for (const record of records) {
      const parsed = parseStoredInvoice(record)
      if (parsed) {
        invoices.push(parsed)
      } else {
        corruptCount += 1
      }
    }

    return { invoices, corruptCount }
  } catch (error) {
    throw toInvoiceStoreError(error, 'read', 'Saved invoices could not be loaded from this browser.')
  }
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  try {
    const db = await openBilloraDb()
    const record = await db.get(STORE_INVOICES, id)

    if (record === undefined) {
      return null
    }

    return readStoredInvoice(record, id)
  } catch (error) {
    throw toInvoiceStoreError(error, 'read', 'This invoice could not be loaded from this browser.')
  }
}

export async function createInvoice(invoice: Invoice): Promise<Invoice> {
  const next = requireInvoice(invoice)

  try {
    const db = await openBilloraDb()
    const existing = await db.get(STORE_INVOICES, next.id)

    if (existing !== undefined) {
      throw new InvoiceStoreError(
        'conflict',
        'An invoice with this id is already saved. The existing record was left unchanged.',
      )
    }

    await db.add(STORE_INVOICES, next)
    return next
  } catch (error) {
    throw toInvoiceStoreError(error, 'write', 'The invoice could not be saved in this browser.')
  }
}

export async function updateInvoice(invoice: Invoice): Promise<Invoice> {
  const incoming = requireInvoice(invoice)

  try {
    const db = await openBilloraDb()
    const existingRecord = await db.get(STORE_INVOICES, incoming.id)

    if (existingRecord === undefined) {
      throw new InvoiceStoreError('not-found', 'This invoice is no longer in the browser database.')
    }

    const existing = readStoredInvoice(existingRecord, incoming.id)
    const next: Invoice = {
      ...incoming,
      createdAt: existing.createdAt,
    }

    await db.put(STORE_INVOICES, next)
    return next
  } catch (error) {
    throw toInvoiceStoreError(error, 'write', 'The invoice could not be updated in this browser.')
  }
}

export async function updateInvoiceStatus(id: string, status: InvoiceStatus, now: string): Promise<Invoice> {
  try {
    const db = await openBilloraDb()
    const existingRecord = await db.get(STORE_INVOICES, id)

    if (existingRecord === undefined) {
      throw new InvoiceStoreError('not-found', 'This invoice is no longer in the browser database.')
    }

    const existing = readStoredInvoice(existingRecord, id)
    const next: Invoice = {
      ...existing,
      status,
      updatedAt: now,
    }

    await db.put(STORE_INVOICES, next)
    return next
  } catch (error) {
    throw toInvoiceStoreError(error, 'write', 'The invoice status could not be updated.')
  }
}

export async function deleteInvoice(id: string): Promise<void> {
  try {
    const db = await openBilloraDb()
    const existing = await db.get(STORE_INVOICES, id)

    if (existing === undefined) {
      throw new InvoiceStoreError('not-found', 'This invoice is no longer in the browser database.')
    }

    await db.delete(STORE_INVOICES, id)
  } catch (error) {
    throw toInvoiceStoreError(error, 'write', 'The invoice could not be deleted from this browser.')
  }
}

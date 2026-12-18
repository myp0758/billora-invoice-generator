import { STORE_INVOICES } from '@/services/db/constants.ts'
import { InvoiceStoreError, toInvoiceStoreError } from '@/services/db/errors.ts'
import { openBilloraDb } from '@/services/db/open.ts'
import { parseStoredInvoice } from '@/services/db/parseInvoice.ts'
import type { Invoice } from '@/types'
import type { ImportMode } from './plan.ts'
import { sameWriteIds, selectImport } from './plan.ts'

export type ImportApplyResult = {
  imported: number
  replaced: number
  skipped: number
}

function readableInvoices(records: unknown[]): Invoice[] {
  const invoices: Invoice[] = []

  for (const record of records) {
    const parsed = parseStoredInvoice(record)
    if (parsed) {
      invoices.push(parsed)
    }
  }

  return invoices
}

/**
 * Writes the confirmed set in one IndexedDB transaction.
 * A quota error or a changed database aborts that transaction, so a failed
 * import does not leave a partial backup in the store.
 */
export async function applyInvoiceImport(input: {
  invoices: readonly Invoice[]
  mode: ImportMode
  expectedWriteIds: readonly string[]
}): Promise<ImportApplyResult> {
  let database

  try {
    database = await openBilloraDb()
  } catch (error) {
    throw toInvoiceStoreError(error, 'unavailable', 'Billora could not open the browser database. Nothing was imported.')
  }

  const tx = database.transaction(STORE_INVOICES, 'readwrite')
  let failed: unknown = null
  let result: ImportApplyResult | null = null

  try {
    const existing = readableInvoices(await tx.store.getAll())
    const selection = selectImport(existing, input.invoices, input.mode)
    const writeIds = selection.writes.map((invoice) => invoice.id)

    if (!sameWriteIds(writeIds, input.expectedWriteIds)) {
      failed = new InvoiceStoreError(
        'conflict',
        'Saved invoices changed before the import finished. Nothing was imported.',
      )
      tx.abort()
    } else {
      const replaced = new Set(selection.replacedIds)

      for (const invoice of selection.writes) {
        if (replaced.has(invoice.id)) {
          await tx.store.put(invoice)
        } else {
          await tx.store.add(invoice)
        }
      }

      result = {
        imported: selection.writes.length,
        replaced: selection.replacedIds.length,
        skipped: selection.skipped,
      }
    }
  } catch (error) {
    failed = error
    try {
      tx.abort()
    } catch {
      // The transaction is already finished or aborted.
    }
  }

  try {
    await tx.done
  } catch (error) {
    failed = failed ?? error
  }

  if (failed || !result) {
    throw toInvoiceStoreError(failed, 'write', 'The backup could not be imported. No invoices were changed.')
  }

  return result
}

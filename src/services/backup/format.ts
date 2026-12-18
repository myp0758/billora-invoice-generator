import { calculateInvoice } from '@/lib/money'
import { parseStoredInvoice } from '@/services/db'
import type { Invoice } from '@/types'

export const BACKUP_FORMAT = 'billora-backup'
export const BACKUP_VERSION = 1

/** A data-URL logo larger than this is rejected. It is above the 512 KB upload limit. */
const MAX_LOGO_DATA_URL_LENGTH = 750_000

export type BilloraBackup = {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exportedAt: string
  invoices: Invoice[]
}

export type BackupResult<T> = { ok: true; value: T } | { ok: false; message: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function invoiceLabel(index: number, invoice: Invoice | null): string {
  if (invoice) {
    return `Invoice ${index + 1} (${invoice.number})`
  }

  return `Invoice ${index + 1}`
}

function isTimestamp(value: string): boolean {
  return !Number.isNaN(Date.parse(value))
}

export function validateBackupInvoice(value: unknown, index: number): BackupResult<Invoice> {
  const invoice = parseStoredInvoice(value)

  if (!invoice) {
    return {
      ok: false,
      message: `${invoiceLabel(index, null)} is missing required invoice data.`,
    }
  }

  if (!isTimestamp(invoice.createdAt) || !isTimestamp(invoice.updatedAt)) {
    return {
      ok: false,
      message: `${invoiceLabel(index, invoice)} has an invalid timestamp.`,
    }
  }

  if (invoice.dueDate < invoice.issueDate) {
    return {
      ok: false,
      message: `${invoiceLabel(index, invoice)} has a due date before its issue date.`,
    }
  }

  if (invoice.business.logoDataUrl && invoice.business.logoDataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
    return {
      ok: false,
      message: `${invoiceLabel(index, invoice)} has a logo that is too large to restore.`,
    }
  }

  const calculation = calculateInvoice({
    lineItems: invoice.lineItems,
    discount: invoice.discount,
  })

  if (!calculation.ok) {
    const detail = calculation.issues[0]?.message ?? 'The totals are not valid.'
    return {
      ok: false,
      message: `${invoiceLabel(index, invoice)} has invalid financial values. ${detail}`,
    }
  }

  return { ok: true, value: invoice }
}

function duplicateMessage(kind: 'id' | 'number', value: string): string {
  if (kind === 'id') {
    return 'This backup contains more than one invoice with the same id.'
  }

  return `This backup contains more than one invoice numbered ${value}.`
}

export function createBackup(invoices: readonly Invoice[], exportedAt: Date): BackupResult<BilloraBackup> {
  const records: Invoice[] = []
  const ids = new Set<string>()
  const numbers = new Set<string>()

  for (const [index, invoice] of invoices.entries()) {
    const checked = validateBackupInvoice(invoice, index)
    if (!checked.ok) {
      return { ok: false, message: `${checked.message} The backup was not created.` }
    }

    if (ids.has(checked.value.id)) {
      return { ok: false, message: `${duplicateMessage('id', checked.value.id)} The backup was not created.` }
    }

    if (numbers.has(checked.value.number)) {
      return { ok: false, message: `${duplicateMessage('number', checked.value.number)} The backup was not created.` }
    }

    ids.add(checked.value.id)
    numbers.add(checked.value.number)
    records.push(checked.value)
  }

  return {
    ok: true,
    value: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: exportedAt.toISOString(),
      invoices: records,
    },
  }
}

export function serializeBackup(backup: BilloraBackup): string {
  return JSON.stringify(backup)
}

export function backupFilename(date: Date): string {
  const year = String(date.getFullYear())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `billora-backup-${year}-${month}-${day}.json`
}

export function readBackup(text: string): BackupResult<BilloraBackup> {
  let parsed: unknown

  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    return { ok: false, message: 'This file is not valid JSON. Nothing was imported.' }
  }

  if (!isRecord(parsed)) {
    return { ok: false, message: 'This file is not a Billora backup. Nothing was imported.' }
  }

  if (parsed.format !== BACKUP_FORMAT) {
    return { ok: false, message: 'This file is not a Billora backup. Nothing was imported.' }
  }

  if (parsed.version !== BACKUP_VERSION) {
    const version = typeof parsed.version === 'number' ? String(parsed.version) : 'an unknown version'
    return {
      ok: false,
      message: `This backup uses version ${version}, which this version of Billora cannot import. Nothing was imported.`,
    }
  }

  if (typeof parsed.exportedAt !== 'string' || !isTimestamp(parsed.exportedAt)) {
    return { ok: false, message: 'This backup is missing a valid export time. Nothing was imported.' }
  }

  if (!Array.isArray(parsed.invoices)) {
    return { ok: false, message: 'This backup does not contain an invoice list. Nothing was imported.' }
  }

  const invoices: Invoice[] = []
  const ids = new Set<string>()
  const numbers = new Set<string>()

  for (const [index, record] of parsed.invoices.entries()) {
    const checked = validateBackupInvoice(record, index)
    if (!checked.ok) {
      return { ok: false, message: `${checked.message} Nothing was imported.` }
    }

    if (ids.has(checked.value.id)) {
      return { ok: false, message: `${duplicateMessage('id', checked.value.id)} Nothing was imported.` }
    }

    if (numbers.has(checked.value.number)) {
      return { ok: false, message: `${duplicateMessage('number', checked.value.number)} Nothing was imported.` }
    }

    ids.add(checked.value.id)
    numbers.add(checked.value.number)
    invoices.push(checked.value)
  }

  return {
    ok: true,
    value: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: parsed.exportedAt,
      invoices,
    },
  }
}

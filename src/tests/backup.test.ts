import { describe, expect, it } from 'vitest'
import { createInvoice, listInvoices } from '@/services/db'
import {
  applyInvoiceImport,
  BACKUP_FORMAT,
  BACKUP_VERSION,
  backupFilename,
  createBackup,
  readBackup,
  selectImport,
  serializeBackup,
} from '@/services/backup'
import { createTestInvoice } from './invoiceFixture'

const secondId = '22222222-2222-4222-8222-222222222222'

function backupText(invoices = [createTestInvoice(), createTestInvoice({ id: secondId, number: 'INV-002' })]) {
  const created = createBackup(invoices, new Date('2026-12-18T12:00:00.000Z'))
  if (!created.ok) {
    throw new Error(created.message)
  }
  return { backup: created.value, text: serializeBackup(created.value) }
}

describe('invoice backup', () => {
  it('names the file with the local export date and keeps integer invoice data', () => {
    expect(backupFilename(new Date(2026, 11, 18, 15, 4))).toBe('billora-backup-2026-12-18.json')
    const { backup } = backupText()
    expect(backup.format).toBe(BACKUP_FORMAT)
    expect(backup.version).toBe(BACKUP_VERSION)
    expect(backup.invoices[0]?.lineItems[0]?.unitPriceMinor).toBe(25000)
    expect(backup.invoices[0]?.createdAt).toBe('2026-12-01T10:00:00.000Z')
    expect(JSON.stringify(backup)).not.toContain('password')
  })

  it('rejects malformed JSON, the wrong format, and an unsupported version', () => {
    expect(readBackup('{').ok).toBe(false)
    expect(readBackup('[]').ok).toBe(false)
    expect(readBackup(JSON.stringify({ format: 'other', version: 1, exportedAt: '2026-12-18T00:00:00.000Z', invoices: [] })).ok).toBe(false)
    const unsupported = readBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 2, exportedAt: '2026-12-18T00:00:00.000Z', invoices: [] }))
    expect(unsupported.ok).toBe(false)
    if (!unsupported.ok) {
      expect(unsupported.message).toMatch(/version 2/)
    }
  })

  it('rejects invalid financial values and duplicate records before any write', async () => {
    const broken = createTestInvoice({
      lineItems: [
        {
          id: 'line-1',
          description: 'Too cheap',
          quantityMilli: 1000,
          unitPriceMinor: -1,
          taxBasisPoints: 0,
          discount: null,
        },
      ],
    })
    expect(readBackup(JSON.stringify({
      format: 'billora-backup',
      version: 1,
      exportedAt: '2026-12-18T00:00:00.000Z',
      invoices: [broken],
    })).ok).toBe(false)

    const duplicate = createTestInvoice()
    const duplicated = readBackup(serializeBackup({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: '2026-12-18T00:00:00.000Z',
      invoices: [duplicate, { ...duplicate }],
    }))
    expect(duplicated.ok).toBe(false)

    const sameNumber = readBackup(serializeBackup({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: '2026-12-18T00:00:00.000Z',
      invoices: [createTestInvoice(), createTestInvoice({ id: secondId })],
    }))
    expect(sameNumber.ok).toBe(false)
    expect(await listInvoices()).toEqual({ invoices: [], corruptCount: 0 })
  })

  it('imports non-conflicting invoices and preserves their ids', async () => {
    const { backup } = backupText()
    const selection = selectImport([], backup.invoices, 'new-only')
    const result = await applyInvoiceImport({
      invoices: backup.invoices,
      mode: 'new-only',
      expectedWriteIds: selection.writes.map((invoice) => invoice.id),
    })

    expect(result).toEqual({ imported: 2, replaced: 0, skipped: 0 })
    const stored = await listInvoices()
    expect(stored.invoices.map((invoice) => invoice.id).sort()).toEqual([backup.invoices[0]?.id, secondId].sort())
    expect(stored.invoices.find((invoice) => invoice.number === 'INV-001')?.createdAt).toBe('2026-12-01T10:00:00.000Z')
  })

  it('skips duplicate ids and duplicate invoice numbers unless replacement is explicit', async () => {
    const existing = createTestInvoice()
    await createInvoice(existing)
    const incoming = [
      createTestInvoice({ client: { ...existing.client, name: 'Updated Client' }, updatedAt: '2026-12-02T00:00:00.000Z' }),
      createTestInvoice({ id: secondId, number: 'INV-009' }),
      createTestInvoice({ id: '33333333-3333-4333-8333-333333333333', number: 'INV-003' }),
    ]
    const created = createBackup(incoming, new Date('2026-12-18T00:00:00.000Z'))
    if (!created.ok) {
      throw new Error(created.message)
    }

    const freshOnly = selectImport([existing], created.value.invoices, 'new-only')
    expect(freshOnly.writes.map((invoice) => invoice.number).sort()).toEqual(['INV-003', 'INV-009'])
    await applyInvoiceImport({
      invoices: created.value.invoices,
      mode: 'new-only',
      expectedWriteIds: freshOnly.writes.map((invoice) => invoice.id),
    })
    const afterSkip = await listInvoices()
    expect(afterSkip.invoices).toHaveLength(3)
    expect(afterSkip.invoices.find((invoice) => invoice.id === existing.id)?.client.name).toBe('Marlow Supply')

    const replacement = selectImport(afterSkip.invoices, created.value.invoices, 'replace-same-id')
    await applyInvoiceImport({
      invoices: created.value.invoices,
      mode: 'replace-same-id',
      expectedWriteIds: replacement.writes.map((invoice) => invoice.id),
    })
    const afterReplace = await listInvoices()
    expect(afterReplace.invoices.find((invoice) => invoice.id === existing.id)?.client.name).toBe('Updated Client')
    expect(afterReplace.invoices.find((invoice) => invoice.id === existing.id)?.createdAt).toBe(existing.createdAt)
    expect(afterReplace.invoices).toHaveLength(3)
  })

  it('does not overwrite a different invoice that already uses the same number', async () => {
    const existing = createTestInvoice()
    await createInvoice(existing)
    const incoming = [createTestInvoice({ id: secondId, number: 'INV-001' })]
    const created = createBackup(incoming, new Date('2026-12-18T00:00:00.000Z'))
    if (!created.ok) {
      throw new Error(created.message)
    }

    const selection = selectImport([existing], created.value.invoices, 'replace-same-id')
    expect(selection.writes).toHaveLength(0)
    const result = await applyInvoiceImport({
      invoices: created.value.invoices,
      mode: 'replace-same-id',
      expectedWriteIds: [],
    })
    expect(result.skipped).toBe(1)
    const stored = await listInvoices()
    expect(stored.invoices).toHaveLength(1)
    expect(stored.invoices[0]?.id).toBe(existing.id)
  })

  it('rolls back the transaction when storage fails during import', async () => {
    const { backup } = backupText()
    const original = IDBObjectStore.prototype.add
    let calls = 0
    IDBObjectStore.prototype.add = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      calls += 1
      if (calls > 1) {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }

    const selection = selectImport([], backup.invoices, 'new-only')
    await expect(applyInvoiceImport({
      invoices: backup.invoices,
      mode: 'new-only',
      expectedWriteIds: selection.writes.map((invoice) => invoice.id),
    })).rejects.toThrow(/storage|imported|saved/i)

    IDBObjectStore.prototype.add = original
    expect(await listInvoices()).toEqual({ invoices: [], corruptCount: 0 })
  })
})

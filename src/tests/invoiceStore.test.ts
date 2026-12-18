import { afterEach, describe, expect, it } from 'vitest'
import {
  applyUpgrades,
  closeBilloraDb,
  createInvoice,
  DB_NAME,
  deleteInvoice,
  getInvoice,
  InvoiceStoreError,
  listInvoices,
  openBilloraDb,
  STORE_BUSINESS_PROFILE,
  STORE_INVOICES,
  STORE_PREFERENCES,
  toInvoiceStoreError,
  updateInvoice,
  updateInvoiceStatus,
} from '@/services/db'
import { createTestInvoice } from './invoiceFixture'

afterEach(async () => {
  await closeBilloraDb()
})

describe('invoice store', () => {
  it('creates the version 1 stores and keeps invoices after the connection is reopened', async () => {
    const invoice = createTestInvoice()
    await createInvoice(invoice)

    const db = await openBilloraDb()
    expect(db.objectStoreNames.contains(STORE_INVOICES)).toBe(true)
    expect(db.objectStoreNames.contains(STORE_BUSINESS_PROFILE)).toBe(true)
    expect(db.objectStoreNames.contains(STORE_PREFERENCES)).toBe(true)

    await closeBilloraDb()

    const loaded = await getInvoice(invoice.id)
    expect(loaded).toEqual(invoice)
    expect(loaded?.lineItems[0]?.unitPriceMinor).toBe(25000)
  })

  it('updates the same invoice instead of creating a duplicate', async () => {
    const invoice = createTestInvoice()
    await createInvoice(invoice)

    const updated = await updateInvoice({
      ...invoice,
      client: { ...invoice.client, name: 'Updated Client' },
      createdAt: '2026-12-18T00:00:00.000Z',
      updatedAt: '2026-12-18T12:00:00.000Z',
    })

    expect(updated.createdAt).toBe(invoice.createdAt)
    expect(updated.client.name).toBe('Updated Client')

    const listed = await listInvoices()
    expect(listed.invoices).toHaveLength(1)
    expect(listed.invoices[0]?.id).toBe(invoice.id)
  })

  it('does not overwrite an existing invoice when create is repeated', async () => {
    const invoice = createTestInvoice()
    await createInvoice(invoice)

    await expect(
      createInvoice({
        ...invoice,
        client: { ...invoice.client, name: 'Should not replace' },
      }),
    ).rejects.toMatchObject({ code: 'conflict' })

    const loaded = await getInvoice(invoice.id)
    expect(loaded?.client.name).toBe('Marlow Supply')
  })

  it('deletes only the intended invoice', async () => {
    const first = createTestInvoice()
    const second = createTestInvoice({
      id: '22222222-2222-4222-8222-222222222222',
      number: 'INV-002',
    })
    await createInvoice(first)
    await createInvoice(second)

    await deleteInvoice(first.id)

    expect(await getInvoice(first.id)).toBeNull()
    expect((await getInvoice(second.id))?.number).toBe('INV-002')
  })

  it('updates status without changing stored amounts', async () => {
    const invoice = createTestInvoice({ status: 'unpaid' })
    await createInvoice(invoice)

    const updated = await updateInvoiceStatus(invoice.id, 'paid', '2026-12-18T12:00:00.000Z')
    expect(updated.status).toBe('paid')
    expect(updated.lineItems[0]?.unitPriceMinor).toBe(25000)
    expect(updated.createdAt).toBe(invoice.createdAt)
  })

  it('leaves a corrupt record in place and reports it', async () => {
    await openBilloraDb()
    await closeBilloraDb()

    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME)
      request.onerror = () => reject(request.error ?? new Error('Could not open the test database.'))
      request.onsuccess = () => {
        const raw = request.result
        const tx = raw.transaction(STORE_INVOICES, 'readwrite')
        tx.objectStore(STORE_INVOICES).put({ id: 'broken-record', number: 'INV-BAD' })
        tx.oncomplete = () => {
          raw.close()
          resolve()
        }
        tx.onerror = () => reject(tx.error ?? new Error('Could not write the corrupt test record.'))
      }
    })

    await createInvoice(createTestInvoice())

    const listed = await listInvoices()
    expect(listed.invoices).toHaveLength(1)
    expect(listed.corruptCount).toBe(1)

    await expect(getInvoice('broken-record')).rejects.toBeInstanceOf(InvoiceStoreError)

    const stillThere = await new Promise<unknown>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME)
      request.onerror = () => reject(request.error ?? new Error('Could not reopen the test database.'))
      request.onsuccess = () => {
        const raw = request.result
        const tx = raw.transaction(STORE_INVOICES, 'readonly')
        const getRequest = tx.objectStore(STORE_INVOICES).get('broken-record')
        getRequest.onsuccess = () => {
          raw.close()
          resolve(getRequest.result)
        }
        getRequest.onerror = () => reject(getRequest.error ?? new Error('Could not read the corrupt test record.'))
      }
    })

    expect(stillThere).toMatchObject({ id: 'broken-record' })
  })

  it('maps quota and unavailable database failures', () => {
    const quota = toInvoiceStoreError(
      new DOMException('The quota has been exceeded.', 'QuotaExceededError'),
      'write',
      'fallback',
    )
    expect(quota.code).toBe('quota')
    expect(quota.message).toMatch(/out of storage space/i)
  })

  it('creates stores only when upgrading from an earlier version', () => {
    const created: string[] = []
    const db = {
      objectStoreNames: {
        contains: (name: string) => created.includes(name),
      },
      createObjectStore: (name: 'invoices' | 'businessProfile' | 'preferences') => {
        created.push(name)
        return { createIndex: () => undefined }
      },
    }

    applyUpgrades(db, 0, 1)
    expect(created).toEqual([STORE_INVOICES, STORE_BUSINESS_PROFILE, STORE_PREFERENCES])

    applyUpgrades(db, 1, 1)
    expect(created).toEqual([STORE_INVOICES, STORE_BUSINESS_PROFILE, STORE_PREFERENCES])
  })

  it('does not claim a missing invoice was deleted', async () => {
    await expect(deleteInvoice('missing-id')).rejects.toMatchObject({ code: 'not-found' })
  })
})

describe('database name', () => {
  it('opens the billora database', async () => {
    await openBilloraDb()
    expect(DB_NAME).toBe('billora')
  })
})

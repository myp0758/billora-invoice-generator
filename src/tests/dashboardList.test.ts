import { describe, expect, it } from 'vitest'
import {
  filterAndSortInvoices,
  summarizeInvoices,
  toInvoiceListItem,
} from '@/features/dashboard/invoiceList'
import { createTestInvoice } from './invoiceFixture'

describe('dashboard invoice list', () => {
  it('groups outstanding and paid amounts by currency', () => {
    const items = [
      toInvoiceListItem(createTestInvoice({ id: 'a', status: 'unpaid', currency: 'USD' }), '2026-12-18'),
      toInvoiceListItem(
        createTestInvoice({
          id: 'b',
          status: 'unpaid',
          currency: 'PKR',
          lineItems: [
            {
              id: 'line-pkr',
              description: 'Support',
              quantityMilli: 1000,
              unitPriceMinor: 100000,
              taxBasisPoints: 0,
              discount: null,
            },
          ],
        }),
        '2026-12-18',
      ),
      toInvoiceListItem(createTestInvoice({ id: 'c', status: 'paid', currency: 'USD' }), '2026-12-18'),
      toInvoiceListItem(createTestInvoice({ id: 'd', status: 'draft', currency: 'EUR' }), '2026-12-18'),
    ]

    const summary = summarizeInvoices(items)
    expect(summary.total).toBe(4)
    expect(summary.draft).toBe(1)
    expect(summary.unpaid).toBe(2)
    expect(summary.paid).toBe(1)
    expect(summary.outstanding).toEqual([
      { currency: 'PKR', amountMinor: 100000 },
      { currency: 'USD', amountMinor: 25000 },
    ])
    expect(summary.paidAmounts).toEqual([{ currency: 'USD', amountMinor: 25000 }])
  })

  it('searches, filters overdue invoices, and sorts by date', () => {
    const items = [
      toInvoiceListItem(
        createTestInvoice({
          id: 'a',
          number: 'INV-010',
          status: 'unpaid',
          dueDate: '2026-12-01',
          issueDate: '2026-11-20',
          client: { name: 'Marlow Supply', email: 'a@test', phone: '', billingAddress: '' },
        }),
        '2026-12-18',
      ),
      toInvoiceListItem(
        createTestInvoice({
          id: 'b',
          number: 'INV-011',
          status: 'draft',
          dueDate: '2026-12-01',
          issueDate: '2026-12-10',
          client: { name: 'Northwind', email: 'b@test', phone: '', billingAddress: '' },
        }),
        '2026-12-18',
      ),
    ]

    expect(filterAndSortInvoices(items, 'marlow', 'all', 'issueDate-desc')).toHaveLength(1)
    expect(filterAndSortInvoices(items, '', 'overdue', 'issueDate-desc').map((item) => item.invoice.id)).toEqual([
      'a',
    ])
    expect(filterAndSortInvoices(items, '', 'all', 'issueDate-asc').map((item) => item.invoice.number)).toEqual([
      'INV-010',
      'INV-011',
    ])
  })
})

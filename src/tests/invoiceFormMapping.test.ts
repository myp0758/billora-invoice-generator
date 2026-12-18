import { describe, expect, it } from 'vitest'
import { invoiceToFormValues } from '@/features/invoices/form/invoiceToForm'
import { toInvoiceDraft } from '@/features/invoices/form/toInvoiceDraft'
import { isInvoiceOverdue } from '@/features/invoices/invoiceStatus'
import { createTestInvoice } from './invoiceFixture'

describe('invoice form mapping', () => {
  it('round-trips stored integers through the form without changing them', () => {
    const invoice = createTestInvoice({
      lineItems: [
        {
          id: 'line-1',
          description: 'Retainer',
          quantityMilli: 2500,
          unitPriceMinor: 1999,
          taxBasisPoints: 750,
          discount: { type: 'percentage', basisPoints: 1000 },
        },
      ],
      discount: { type: 'fixed', amountMinor: 4500 },
    })

    const form = invoiceToFormValues(invoice)
    const roundTrip = toInvoiceDraft(form, {
      id: invoice.id,
      createdAt: invoice.createdAt,
      now: invoice.updatedAt,
      status: invoice.status,
    })

    expect(form.lineItems[0]?.quantity).toBe('2.5')
    expect(form.lineItems[0]?.unitPrice).toBe('19.99')
    expect(form.lineItems[0]?.taxPercent).toBe('7.5')
    expect(roundTrip.lineItems[0]?.quantityMilli).toBe(2500)
    expect(roundTrip.lineItems[0]?.unitPriceMinor).toBe(1999)
    expect(roundTrip.lineItems[0]?.taxBasisPoints).toBe(750)
    expect(roundTrip.lineItems[0]?.discount).toEqual({ type: 'percentage', basisPoints: 1000 })
    expect(roundTrip.discount).toEqual({ type: 'fixed', amountMinor: 4500 })
    expect(roundTrip.id).toBe(invoice.id)
    expect(roundTrip.createdAt).toBe(invoice.createdAt)
  })
})

describe('overdue status', () => {
  it('marks only unpaid invoices with a due date before today', () => {
    const unpaid = createTestInvoice({ status: 'unpaid', dueDate: '2026-12-01' })
    const draft = createTestInvoice({ status: 'draft', dueDate: '2026-12-01' })
    const paid = createTestInvoice({ status: 'paid', dueDate: '2026-12-01' })

    expect(isInvoiceOverdue(unpaid, '2026-12-18')).toBe(true)
    expect(isInvoiceOverdue(draft, '2026-12-18')).toBe(false)
    expect(isInvoiceOverdue(paid, '2026-12-18')).toBe(false)
    expect(isInvoiceOverdue(createTestInvoice({ status: 'unpaid', dueDate: '2026-12-18' }), '2026-12-18')).toBe(
      false,
    )
  })
})

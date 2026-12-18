import { describe, expect, it } from 'vitest'
import { createDefaultInvoiceForm } from '@/features/invoices/form/defaultInvoiceForm'
import { toInvoiceDraft } from '@/features/invoices/form/toInvoiceDraft'
import { invoiceFormSchema, type InvoiceFormValues } from '@/schemas/invoiceForm'

function validForm(overrides: Partial<InvoiceFormValues> = {}): InvoiceFormValues {
  const defaults = createDefaultInvoiceForm(new Date('2026-12-18T09:00:00'))

  return {
    ...defaults,
    businessName: 'Northwind Studio',
    businessEmail: 'hello@northwind.test',
    clientName: 'Marlow Supply',
    clientEmail: 'ap@marlow.test',
    lineItems: [
      {
        ...defaults.lineItems[0]!,
        description: 'Brand workshop',
        quantity: '1.5',
        unitPrice: '250.00',
        taxPercent: '15',
      },
    ],
    ...overrides,
  }
}

describe('invoice form schema', () => {
  it('accepts a complete invoice form', () => {
    const result = invoiceFormSchema.safeParse(validForm())
    expect(result.success).toBe(true)
  })

  it('requires business and client names and emails', () => {
    const result = invoiceFormSchema.safeParse(
      validForm({
        businessName: '',
        businessEmail: '',
        clientName: '',
        clientEmail: '',
      }),
    )

    expect(result.success).toBe(false)
    if (result.success) {
      return
    }

    const messages = result.error.issues.map((issue) => issue.message)
    expect(messages).toEqual(
      expect.arrayContaining([
        'Enter a business name.',
        'Enter a business email.',
        'Enter a client name.',
        'Enter a client email.',
      ]),
    )
  })

  it('rejects invalid email addresses', () => {
    const result = invoiceFormSchema.safeParse(
      validForm({
        businessEmail: 'not-an-email',
        clientEmail: 'also-bad',
      }),
    )

    expect(result.success).toBe(false)
    if (result.success) {
      return
    }

    const messages = result.error.issues.map((issue) => issue.message)
    expect(messages).toEqual(
      expect.arrayContaining(['Enter a valid business email.', 'Enter a valid client email.']),
    )
  })

  it('rejects invalid dates and a due date before the issue date', () => {
    const invalid = invoiceFormSchema.safeParse(
      validForm({
        issueDate: '2026-02-31',
        dueDate: '18-12-2026',
      }),
    )
    expect(invalid.success).toBe(false)

    const reversed = invoiceFormSchema.safeParse(
      validForm({
        issueDate: '2026-12-20',
        dueDate: '2026-12-10',
      }),
    )
    expect(reversed.success).toBe(false)
    if (reversed.success) {
      return
    }

    expect(reversed.error.issues.map((issue) => issue.message)).toContain(
      'Due date cannot be before the issue date.',
    )
  })

  it('rejects negative quantity, negative price, invalid tax, and invalid discounts', () => {
    const negativeQuantity = invoiceFormSchema.safeParse(
      validForm({
        lineItems: [{ ...validForm().lineItems[0]!, quantity: '-1' }],
      }),
    )
    expect(negativeQuantity.success).toBe(false)

    const negativePrice = invoiceFormSchema.safeParse(
      validForm({
        lineItems: [{ ...validForm().lineItems[0]!, unitPrice: '-10' }],
      }),
    )
    expect(negativePrice.success).toBe(false)

    const invalidTax = invoiceFormSchema.safeParse(
      validForm({
        lineItems: [{ ...validForm().lineItems[0]!, taxPercent: '120' }],
      }),
    )
    expect(invalidTax.success).toBe(false)

    const invalidPercentDiscount = invoiceFormSchema.safeParse(
      validForm({
        lineItems: [
          {
            ...validForm().lineItems[0]!,
            discountType: 'percentage',
            discountValue: '150',
          },
        ],
      }),
    )
    expect(invalidPercentDiscount.success).toBe(false)

    const invalidFixedDiscount = invoiceFormSchema.safeParse(
      validForm({
        lineItems: [
          {
            ...validForm().lineItems[0]!,
            discountType: 'fixed',
            discountValue: '-5',
          },
        ],
      }),
    )
    expect(invalidFixedDiscount.success).toBe(false)
  })

  it('maps a valid form onto the invoice draft contract', () => {
    const values = invoiceFormSchema.parse(
      validForm({
        currency: 'PKR',
        lineItems: [
          {
            ...validForm().lineItems[0]!,
            discountType: 'percentage',
            discountValue: '10',
          },
        ],
      }),
    )

    const draft = toInvoiceDraft(values, {
      id: '11111111-1111-4111-8111-111111111111',
      createdAt: '2026-12-18T09:00:00.000Z',
      now: '2026-12-18T09:05:00.000Z',
    })

    expect(draft.status).toBe('draft')
    expect(draft.templateId).toBe('professional')
    expect(draft.currency).toBe('PKR')
    expect(draft.business.name).toBe('Northwind Studio')
    expect(draft.client.email).toBe('ap@marlow.test')
    expect(draft.lineItems[0]?.quantityMilli).toBe(1500)
    expect(draft.lineItems[0]?.unitPriceMinor).toBe(25000)
    expect(draft.lineItems[0]?.taxBasisPoints).toBe(1500)
    expect(draft.lineItems[0]?.discount).toEqual({ type: 'percentage', basisPoints: 1000 })
    expect(draft.discount).toBeNull()
    expect(draft.paymentInstructions).toBe('')
    expect(draft.terms).toBe('')
    expect(draft.business.logoDataUrl).toBeNull()
  })
})

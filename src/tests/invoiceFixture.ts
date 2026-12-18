import type { Invoice } from '@/types'

export function createTestInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    number: 'INV-001',
    status: 'draft',
    issueDate: '2026-12-01',
    dueDate: '2026-12-15',
    currency: 'USD',
    templateId: 'professional',
    paymentTerms: 'Due within 14 days',
    business: {
      name: 'Northwind Studio',
      email: 'hello@northwind.test',
      phone: '',
      address: '12 Market Street',
      logoDataUrl: null,
      taxId: '',
      website: '',
    },
    client: {
      name: 'Marlow Supply',
      email: 'ap@marlow.test',
      phone: '',
      billingAddress: '88 Harbor Road',
    },
    lineItems: [
      {
        id: 'line-1',
        description: 'Brand workshop',
        quantityMilli: 1000,
        unitPriceMinor: 25000,
        taxBasisPoints: 0,
        discount: null,
      },
    ],
    discount: null,
    notes: '',
    paymentInstructions: 'Pay by bank transfer.',
    terms: 'Payment is due on the due date.',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

/**
 * Illustrative document used by the marketing previews.
 * The figures are written out as text. They are not produced by the calculation engine.
 */
export const sampleInvoice = {
  number: 'INV-1042',
  issueDate: '18 Dec 2026',
  dueDate: '17 Jan 2027',
  currency: 'USD',
  businessName: 'Fieldnote Studio',
  businessLines: ['14 King Street', 'Lahore', 'hello@fieldnote.studio'],
  clientName: 'Marlow Supply',
  clientLines: ['Accounts payable', '88 Market Road', 'Karachi'],
  lines: [
    {
      description: 'Identity system',
      detail: 'Wordmark, color, and type',
      quantity: '1',
      price: '$1,200.00',
      amount: '$1,200.00',
    },
    {
      description: 'Art direction',
      detail: 'Six review sessions',
      quantity: '6',
      price: '$150.00',
      amount: '$900.00',
    },
  ],
  subtotal: '$2,100.00',
  taxLabel: 'Tax 10%',
  tax: '$210.00',
  total: '$2,310.00',
  notes: 'Payment is due within 30 days.',
} as const

export type PreviewDensity = 'comfortable' | 'compact'

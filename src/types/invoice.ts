import type { CurrencyCode } from './currency.ts'
import type { TemplateId } from './template.ts'

/**
 * A discount is either a percentage in basis points or a fixed minor-unit amount.
 * 1500 basis points = 15.00%. Fixed amounts use the invoice currency.
 */
export type Discount =
  | { type: 'percentage'; basisPoints: number }
  | { type: 'fixed'; amountMinor: number }

/**
 * Business details copied onto an invoice at save time.
 * Later edits to the saved business profile do not rewrite existing invoices.
 */
export type BusinessSnapshot = {
  name: string
  email: string
  phone: string
  address: string
  /** Image data URL. Null when the invoice has no logo. */
  logoDataUrl: string | null
  taxId: string
  website: string
}

/** Client details copied onto an invoice at save time. */
export type ClientSnapshot = {
  name: string
  email: string
  phone: string
  billingAddress: string
}

/**
 * Status stored on the invoice.
 * Overdue is derived: status is `unpaid` and `dueDate` is before today's local calendar date.
 */
export type InvoiceStatus = 'draft' | 'unpaid' | 'paid'

export type LineItem = {
  id: string
  description: string
  /** Quantity scaled by 1000. 1.5 units is stored as 1500. */
  quantityMilli: number
  /** Tax-exclusive unit price in minor currency units. */
  unitPriceMinor: number
  /** Tax rate in basis points, from 0 through 10000. */
  taxBasisPoints: number
  discount: Discount | null
}

export type Invoice = {
  id: string
  number: string
  status: InvoiceStatus
  /** Calendar date as YYYY-MM-DD, so the day does not shift with timezone. */
  issueDate: string
  dueDate: string
  currency: CurrencyCode
  templateId: TemplateId
  paymentTerms: string
  business: BusinessSnapshot
  client: ClientSnapshot
  lineItems: LineItem[]
  /** Invoice-level discount applied to the pre-tax subtotal. */
  discount: Discount | null
  notes: string
  paymentInstructions: string
  terms: string
  /** ISO-8601 timestamps. */
  createdAt: string
  updatedAt: string
}

/** Per-line result produced by the calculation engine. UI and PDF both consume this. */
export type LineItemCalculation = {
  lineItemId: string
  extensionMinor: number
  discountMinor: number
  netMinor: number
  taxMinor: number
  totalMinor: number
}

/** Invoice result produced by the calculation engine. */
export type InvoiceCalculation = {
  lines: LineItemCalculation[]
  subtotalMinor: number
  lineDiscountTotalMinor: number
  invoiceDiscountMinor: number
  taxTotalMinor: number
  totalMinor: number
}

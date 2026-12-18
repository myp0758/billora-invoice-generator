import { isIsoDate } from '@/schemas/isoDate'
import { CURRENCY_CODES, TEMPLATE_IDS, type CurrencyCode, type Discount, type Invoice, type InvoiceStatus, type LineItem, type TemplateId } from '@/types'

const INVOICE_STATUSES = ['draft', 'unpaid', 'paid'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && CURRENCY_CODES.some((code) => code === value)
}

function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === 'string' && TEMPLATE_IDS.some((id) => id === value)
}

function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return typeof value === 'string' && INVOICE_STATUSES.some((status) => status === value)
}

function parseDiscount(value: unknown): Discount | null | undefined {
  if (value === null) {
    return null
  }

  if (!isRecord(value) || !isString(value.type)) {
    return undefined
  }

  if (value.type === 'percentage' && isInteger(value.basisPoints)) {
    return { type: 'percentage', basisPoints: value.basisPoints }
  }

  if (value.type === 'fixed' && isInteger(value.amountMinor)) {
    return { type: 'fixed', amountMinor: value.amountMinor }
  }

  return undefined
}

function parseLineItem(value: unknown): LineItem | null {
  if (!isRecord(value)) {
    return null
  }

  const discount = parseDiscount(value.discount)

  if (
    !isNonEmptyString(value.id) ||
    !isString(value.description) ||
    !isInteger(value.quantityMilli) ||
    !isInteger(value.unitPriceMinor) ||
    !isInteger(value.taxBasisPoints) ||
    discount === undefined
  ) {
    return null
  }

  return {
    id: value.id,
    description: value.description,
    quantityMilli: value.quantityMilli,
    unitPriceMinor: value.unitPriceMinor,
    taxBasisPoints: value.taxBasisPoints,
    discount,
  }
}

function parseLogo(value: unknown): string | null | undefined {
  if (value === null) {
    return null
  }

  if (typeof value === 'string' && value.startsWith('data:image/')) {
    return value
  }

  return undefined
}

/**
 * Reads a stored invoice without trusting IndexedDB to preserve the domain shape.
 * Derived totals are ignored if an older record happens to contain them.
 */
export function parseStoredInvoice(value: unknown): Invoice | null {
  if (!isRecord(value) || !isRecord(value.business) || !isRecord(value.client) || !Array.isArray(value.lineItems)) {
    return null
  }

  const discount = parseDiscount(value.discount)
  const logoDataUrl = parseLogo(value.business.logoDataUrl)
  const lineItems: LineItem[] = []

  for (const item of value.lineItems) {
    const parsed = parseLineItem(item)
    if (!parsed) {
      return null
    }
    lineItems.push(parsed)
  }

  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.number) ||
    !isInvoiceStatus(value.status) ||
    !isString(value.issueDate) ||
    !isIsoDate(value.issueDate) ||
    !isString(value.dueDate) ||
    !isIsoDate(value.dueDate) ||
    !isCurrencyCode(value.currency) ||
    !isTemplateId(value.templateId) ||
    !isString(value.paymentTerms) ||
    !isString(value.business.name) ||
    !isString(value.business.email) ||
    !isString(value.business.phone) ||
    !isString(value.business.address) ||
    logoDataUrl === undefined ||
    !isString(value.business.taxId) ||
    !isString(value.business.website) ||
    !isString(value.client.name) ||
    !isString(value.client.email) ||
    !isString(value.client.phone) ||
    !isString(value.client.billingAddress) ||
    discount === undefined ||
    !isString(value.notes) ||
    !isString(value.paymentInstructions) ||
    !isString(value.terms) ||
    !isNonEmptyString(value.createdAt) ||
    !isNonEmptyString(value.updatedAt) ||
    lineItems.length === 0
  ) {
    return null
  }

  return {
    id: value.id,
    number: value.number,
    status: value.status,
    issueDate: value.issueDate,
    dueDate: value.dueDate,
    currency: value.currency,
    templateId: value.templateId,
    paymentTerms: value.paymentTerms,
    business: {
      name: value.business.name,
      email: value.business.email,
      phone: value.business.phone,
      address: value.business.address,
      logoDataUrl,
      taxId: value.business.taxId,
      website: value.business.website,
    },
    client: {
      name: value.client.name,
      email: value.client.email,
      phone: value.client.phone,
      billingAddress: value.client.billingAddress,
    },
    lineItems,
    discount,
    notes: value.notes,
    paymentInstructions: value.paymentInstructions,
    terms: value.terms,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  }
}

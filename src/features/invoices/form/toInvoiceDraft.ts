import { requireScaledDecimal } from '@/schemas/parseScaledDecimal'
import { MAX_AMOUNT_MINOR, MAX_BASIS_POINTS, MAX_QUANTITY_MILLI } from '@/lib/money'
import type { InvoiceFormLineItem, InvoiceFormValues } from '@/schemas/invoiceForm'
import type { Discount, Invoice, InvoiceStatus, LineItem } from '@/types'

type DraftMeta = {
  id: string
  createdAt: string
  now: string
  status?: InvoiceStatus
}

function toDiscount(type: InvoiceFormValues['invoiceDiscountType'], value: string): Discount | null {
  if (type === 'none') {
    return null
  }

  if (type === 'percentage') {
    return {
      type: 'percentage',
      basisPoints: requireScaledDecimal(value, 2, MAX_BASIS_POINTS),
    }
  }

  return {
    type: 'fixed',
    amountMinor: requireScaledDecimal(value, 2, MAX_AMOUNT_MINOR),
  }
}

function toLineItem(item: InvoiceFormLineItem): LineItem {
  return {
    id: item.id,
    description: item.description.trim(),
    quantityMilli: requireScaledDecimal(item.quantity, 3, MAX_QUANTITY_MILLI),
    unitPriceMinor: requireScaledDecimal(item.unitPrice, 2, MAX_AMOUNT_MINOR),
    taxBasisPoints: requireScaledDecimal(item.taxPercent, 2, MAX_BASIS_POINTS),
    discount: toDiscount(item.discountType, item.discountValue),
  }
}

/**
 * Maps validated form strings onto the Phase 1 Invoice contract.
 * This is input normalization. Totals come from `calculateInvoice`.
 */
export function toInvoiceDraft(values: InvoiceFormValues, meta: DraftMeta): Invoice {
  return {
    id: meta.id,
    number: values.number.trim(),
    status: meta.status ?? 'draft',
    issueDate: values.issueDate,
    dueDate: values.dueDate,
    currency: values.currency,
    templateId: values.templateId,
    paymentTerms: values.paymentTerms.trim(),
    business: {
      name: values.businessName.trim(),
      email: values.businessEmail.trim(),
      phone: values.businessPhone.trim(),
      address: values.businessAddress.trim(),
      logoDataUrl: values.logoDataUrl,
      taxId: values.taxId.trim(),
      website: values.website.trim(),
    },
    client: {
      name: values.clientName.trim(),
      email: values.clientEmail.trim(),
      phone: values.clientPhone.trim(),
      billingAddress: values.billingAddress.trim(),
    },
    lineItems: values.lineItems.map(toLineItem),
    discount: toDiscount(values.invoiceDiscountType, values.invoiceDiscountValue),
    notes: values.notes.trim(),
    paymentInstructions: values.paymentInstructions.trim(),
    terms: values.terms.trim(),
    createdAt: meta.createdAt,
    updatedAt: meta.now,
  }
}

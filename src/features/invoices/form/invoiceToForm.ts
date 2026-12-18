import { MINOR_UNIT_FACTOR, QUANTITY_SCALE } from '@/lib/money'
import type { InvoiceFormLineItem, InvoiceFormValues } from '@/schemas/invoiceForm'
import type { Discount, Invoice, LineItem } from '@/types'
import { formatScaled } from './formatScaled'

function discountFields(discount: Discount | null): {
  discountType: InvoiceFormValues['invoiceDiscountType']
  discountValue: string
} {
  if (discount === null) {
    return { discountType: 'none', discountValue: '' }
  }

  if (discount.type === 'percentage') {
    return {
      discountType: 'percentage',
      discountValue: formatScaled(discount.basisPoints, MINOR_UNIT_FACTOR),
    }
  }

  return {
    discountType: 'fixed',
    discountValue: formatScaled(discount.amountMinor, MINOR_UNIT_FACTOR),
  }
}

function lineToForm(item: LineItem): InvoiceFormLineItem {
  const discount = discountFields(item.discount)

  return {
    id: item.id,
    description: item.description,
    quantity: formatScaled(item.quantityMilli, QUANTITY_SCALE),
    unitPrice: formatScaled(item.unitPriceMinor, MINOR_UNIT_FACTOR),
    taxPercent: formatScaled(item.taxBasisPoints, MINOR_UNIT_FACTOR),
    discountType: discount.discountType,
    discountValue: discount.discountValue,
  }
}

/**
 * Maps a stored invoice onto the form without changing integer money,
 * quantity, or percentage values.
 */
export function invoiceToFormValues(invoice: Invoice): InvoiceFormValues {
  const invoiceDiscount = discountFields(invoice.discount)

  return {
    businessName: invoice.business.name,
    businessEmail: invoice.business.email,
    businessPhone: invoice.business.phone,
    businessAddress: invoice.business.address,
    taxId: invoice.business.taxId,
    website: invoice.business.website,
    clientName: invoice.client.name,
    clientEmail: invoice.client.email,
    clientPhone: invoice.client.phone,
    billingAddress: invoice.client.billingAddress,
    number: invoice.number,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    currency: invoice.currency,
    paymentTerms: invoice.paymentTerms,
    notes: invoice.notes,
    paymentInstructions: invoice.paymentInstructions,
    terms: invoice.terms,
    templateId: invoice.templateId,
    logoDataUrl: invoice.business.logoDataUrl,
    invoiceDiscountType: invoiceDiscount.discountType,
    invoiceDiscountValue: invoiceDiscount.discountValue,
    lineItems: invoice.lineItems.map(lineToForm),
  }
}

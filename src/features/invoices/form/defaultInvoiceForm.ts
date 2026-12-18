import { DEFAULT_PREFERENCES } from '@/types'
import type { InvoiceFormLineItem, InvoiceFormValues } from '@/schemas/invoiceForm'
import { addDaysIso, todayIsoDate } from '@/schemas/isoDate'

export function createEmptyLineItem(): InvoiceFormLineItem {
  return {
    id: crypto.randomUUID(),
    description: '',
    quantity: '1',
    unitPrice: '',
    taxPercent: '0',
    discountType: 'none',
    discountValue: '',
  }
}

export function createDefaultInvoiceForm(now = new Date()): InvoiceFormValues {
  const issueDate = todayIsoDate(now)

  return {
    businessName: '',
    businessEmail: '',
    businessPhone: '',
    businessAddress: '',
    taxId: '',
    website: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    billingAddress: '',
    number: 'INV-001',
    issueDate,
    dueDate: addDaysIso(issueDate, 14),
    currency: DEFAULT_PREFERENCES.defaultCurrency,
    paymentTerms: 'Due within 14 days',
    notes: '',
    paymentInstructions: '',
    terms: '',
    templateId: DEFAULT_PREFERENCES.defaultTemplateId,
    logoDataUrl: null,
    invoiceDiscountType: 'none',
    invoiceDiscountValue: '',
    lineItems: [createEmptyLineItem()],
  }
}

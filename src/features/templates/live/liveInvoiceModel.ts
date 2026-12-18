import {
  formatInvoiceDate,
  formatMoney,
  formatQuantity,
  MAX_AMOUNT_MINOR,
  MAX_QUANTITY_MILLI,
} from '@/lib/money'
import type { FormCalculationState } from '@/features/invoices/form/calculateForm'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { parseScaledDecimal } from '@/schemas/parseScaledDecimal'
import type { CurrencyCode, TemplateId } from '@/types'

export type LiveInvoiceLine = {
  id: string
  description: string
  quantityLabel: string
  unitPriceLabel: string
  amountLabel: string
}

export type LiveInvoiceModel = {
  templateId: TemplateId
  number: string
  issueDateLabel: string
  dueDateLabel: string
  currency: CurrencyCode
  businessName: string
  businessLines: string[]
  logoDataUrl: string | null
  clientName: string
  clientLines: string[]
  lines: LiveInvoiceLine[]
  notes: string
  paymentTerms: string
  paymentInstructions: string
  terms: string
  totals: {
    subtotal: string
    lineDiscounts: string
    invoiceDiscount: string
    tax: string
    total: string
  } | null
  totalsMessage: string | null
}

function present(value: string, fallback: string): string {
  const trimmed = value.trim()
  return trimmed === '' ? fallback : trimmed
}

export function buildLiveInvoiceModel(
  values: InvoiceFormValues,
  calculation: FormCalculationState,
): LiveInvoiceModel {
  const currency = values.currency
  const ready = calculation.status === 'ready' ? calculation.result.value : null

  return {
    templateId: values.templateId,
    number: present(values.number, 'Untitled invoice'),
    issueDateLabel: values.issueDate ? formatInvoiceDate(values.issueDate) : '—',
    dueDateLabel: values.dueDate ? formatInvoiceDate(values.dueDate) : '—',
    currency,
    businessName: present(values.businessName, 'Your business'),
    businessLines: [values.businessAddress, values.businessEmail, values.businessPhone, values.website, values.taxId]
      .map((line) => line.trim())
      .filter(Boolean),
    logoDataUrl: values.logoDataUrl,
    clientName: present(values.clientName, 'Client'),
    clientLines: [values.billingAddress, values.clientEmail, values.clientPhone]
      .map((line) => line.trim())
      .filter(Boolean),
    lines: values.lineItems.map((item, index) => {
      const calculated = ready?.lines[index]
      const quantity = parseScaledDecimal(item.quantity, 3, MAX_QUANTITY_MILLI)
      const unitPrice = parseScaledDecimal(item.unitPrice, 2, MAX_AMOUNT_MINOR)

      return {
        id: item.id,
        description: present(item.description, 'Untitled item'),
        quantityLabel: quantity.ok ? formatQuantity(quantity.value) : '—',
        unitPriceLabel: unitPrice.ok ? formatMoney(unitPrice.value, currency) : '—',
        amountLabel: calculated ? formatMoney(calculated.totalMinor, currency) : '—',
      }
    }),
    notes: values.notes.trim(),
    paymentTerms: values.paymentTerms.trim(),
    paymentInstructions: values.paymentInstructions.trim(),
    terms: values.terms.trim(),
    totals: ready
      ? {
          subtotal: formatMoney(ready.subtotalMinor, currency),
          lineDiscounts: formatMoney(ready.lineDiscountTotalMinor, currency),
          invoiceDiscount: formatMoney(ready.invoiceDiscountMinor, currency),
          tax: formatMoney(ready.taxTotalMinor, currency),
          total: formatMoney(ready.totalMinor, currency),
        }
      : null,
    totalsMessage: calculation.status === 'ready' ? null : calculation.message,
  }
}

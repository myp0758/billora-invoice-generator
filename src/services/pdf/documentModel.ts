import { calculateInvoice, formatInvoiceDate, formatMoney, formatQuantity } from '@/lib/money'
import type { Invoice, InvoiceCalculation, TemplateId } from '@/types'

export type PdfLine = {
  description: string
  quantityLabel: string
  unitPriceLabel: string
  amountLabel: string
}

export type PdfInvoiceModel = {
  templateId: TemplateId
  number: string
  issueDateLabel: string
  dueDateLabel: string
  currency: Invoice['currency']
  statusLabel: string
  businessName: string
  businessLines: string[]
  logoDataUrl: string | null
  clientName: string
  clientLines: string[]
  lines: PdfLine[]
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
  }
  calculation: InvoiceCalculation
}

function presentLines(values: string[]): string[] {
  return values.map((value) => value.trim()).filter(Boolean)
}

export function buildPdfInvoiceModel(invoice: Invoice): PdfInvoiceModel {
  const result = calculateInvoice({
    lineItems: invoice.lineItems,
    discount: invoice.discount,
  })

  if (!result.ok) {
    throw new Error(result.issues[0]?.message ?? 'This invoice cannot be totaled, so a PDF was not created.')
  }

  const calculation = result.value

  return {
    templateId: invoice.templateId,
    number: invoice.number,
    issueDateLabel: formatInvoiceDate(invoice.issueDate),
    dueDateLabel: formatInvoiceDate(invoice.dueDate),
    currency: invoice.currency,
    statusLabel: invoice.status === 'draft' ? 'Draft' : invoice.status === 'paid' ? 'Paid' : 'Unpaid',
    businessName: invoice.business.name,
    businessLines: presentLines([
      invoice.business.address,
      invoice.business.email,
      invoice.business.phone,
      invoice.business.website,
      invoice.business.taxId,
    ]),
    logoDataUrl: invoice.business.logoDataUrl,
    clientName: invoice.client.name,
    clientLines: presentLines([invoice.client.billingAddress, invoice.client.email, invoice.client.phone]),
    lines: invoice.lineItems.map((item, index) => {
      const line = calculation.lines[index]
      return {
        description: item.description.trim() === '' ? 'Untitled item' : item.description,
        quantityLabel: formatQuantity(item.quantityMilli),
        unitPriceLabel: formatMoney(item.unitPriceMinor, invoice.currency),
        amountLabel: line ? formatMoney(line.totalMinor, invoice.currency) : formatMoney(0, invoice.currency),
      }
    }),
    notes: invoice.notes.trim(),
    paymentTerms: invoice.paymentTerms.trim(),
    paymentInstructions: invoice.paymentInstructions.trim(),
    terms: invoice.terms.trim(),
    totals: {
      subtotal: formatMoney(calculation.subtotalMinor, invoice.currency),
      lineDiscounts: formatMoney(calculation.lineDiscountTotalMinor, invoice.currency),
      invoiceDiscount: formatMoney(calculation.invoiceDiscountMinor, invoice.currency),
      tax: formatMoney(calculation.taxTotalMinor, invoice.currency),
      total: formatMoney(calculation.totalMinor, invoice.currency),
    },
    calculation,
  }
}

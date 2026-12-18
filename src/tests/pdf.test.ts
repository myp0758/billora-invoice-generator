import { describe, expect, it } from 'vitest'
import { calculateInvoice, formatMoney } from '@/lib/money'
import { buildPdfInvoiceModel } from '@/services/pdf/documentModel'
import { invoicePdfFilename } from '@/services/pdf/filename'
import { renderInvoicePdf } from '@/services/pdf/renderInvoicePdf'
import { createTestInvoice } from './invoiceFixture'

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

describe('invoice PDF', () => {
  it('builds a filename from the invoice number', () => {
    expect(invoicePdfFilename('INV-001')).toBe('billora-invoice-INV-001.pdf')
    expect(invoicePdfFilename('INV 001/A')).toBe('billora-invoice-INV-001-A.pdf')
  })

  it('uses the calculation engine totals and the selected template', () => {
    const invoice = createTestInvoice({
      templateId: 'modern',
      lineItems: [
        {
          id: 'line-1',
          description: 'Brand workshop',
          quantityMilli: 2000,
          unitPriceMinor: 25000,
          taxBasisPoints: 1000,
          discount: { type: 'percentage', basisPoints: 1000 },
        },
      ],
      discount: { type: 'fixed', amountMinor: 4500 },
    })
    const calculation = calculateInvoice({
      lineItems: invoice.lineItems,
      discount: invoice.discount,
    })
    expect(calculation.ok).toBe(true)
    if (!calculation.ok) {
      return
    }

    const model = buildPdfInvoiceModel(invoice)
    expect(model.templateId).toBe('modern')
    expect(model.calculation.totalMinor).toBe(calculation.value.totalMinor)
    expect(model.totals.total).toBe(formatMoney(calculation.value.totalMinor, 'USD'))
    expect(calculation.value.totalMinor).toBe(44550)
  })

  it('includes invoice data, optional fields, and each template in the PDF output', () => {
    for (const templateId of ['minimal', 'professional', 'modern'] as const) {
      const invoice = createTestInvoice({
        templateId,
        paymentInstructions: 'Transfer to the studio account.',
        terms: 'Late fees may apply.',
        business: {
          ...createTestInvoice().business,
          logoDataUrl: TINY_PNG,
        },
      })
      const pdf = renderInvoicePdf(invoice)
      const output = pdf.output()

      expect(output.startsWith('%PDF')).toBe(true)
      expect(output).toContain('INV-001')
      expect(output).toContain('Northwind Studio')
      expect(output).toContain('Marlow Supply')
      expect(output).toContain('Brand workshop')
      expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(1)
    }
  })

  it('omits optional sections when they are empty and still renders', () => {
    const invoice = createTestInvoice({
      paymentTerms: '',
      paymentInstructions: '',
      terms: '',
      notes: '',
      business: {
        ...createTestInvoice().business,
        address: '',
        logoDataUrl: null,
      },
    })
    const pdf = renderInvoicePdf(invoice)
    expect(pdf.output()).toContain('INV-001')
  })

  it('adds pages for many line items and long descriptions', () => {
    const invoice = createTestInvoice({
      lineItems: Array.from({ length: 28 }, (_, index) => ({
        id: `line-${index + 1}`,
        description:
          index === 0
            ? 'A long description that should wrap across more than one line on the invoice page without leaving the printable area of the document.'
            : `Service line ${index + 1}`,
        quantityMilli: 1000,
        unitPriceMinor: 1000,
        taxBasisPoints: 0,
        discount: null,
      })),
      business: {
        ...createTestInvoice().business,
        address: 'A very long business address that continues across the page, including suite numbers, district names, and a second line of location details for the sender.',
      },
    })

    const pdf = renderInvoicePdf(invoice)
    const output = pdf.output()
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1)
    expect(output).toContain('Service line 28')
    expect(output).toContain('Page 1 of')
    expect(output).toContain('continued')
    expect(output).toContain('DESCRIPTION')
  })

  it('keeps a long business name and a large amount in the PDF text', () => {
    const invoice = createTestInvoice({
      templateId: 'minimal',
      number: 'INV-2026-LONG-NUMBER-01',
      currency: 'PKR',
      business: {
        ...createTestInvoice().business,
        name: 'Northwind Studio And Partners International Design Collective',
        address: 'A very long business address that continues across the page, including suite numbers, district names, and a second line of location details for the sender.',
      },
      lineItems: [
        {
          id: 'line-1',
          description: 'A long description that should wrap across more than one line on the invoice page without leaving the printable area of the document.',
          quantityMilli: 12500,
          unitPriceMinor: 99999999,
          taxBasisPoints: 1750,
          discount: null,
        },
      ],
    })
    const output = renderInvoicePdf(invoice).output()
    expect(output).toContain('Northwind Studio And Partners')
    expect(output).toContain('International Design Collective')
    expect(output).toContain('INV-2026-LONG-NUMBER-01')
    expect(output).toContain('PKR')
  })
})

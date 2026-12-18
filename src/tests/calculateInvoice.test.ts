import { describe, expect, it } from 'vitest'
import {
  calculateInvoice,
  divRoundHalfAwayFromZero,
  formatMoney,
  type InvoiceCalculationInput,
} from '@/lib/money'
import type { LineItem } from '@/types'
import { CURRENCY_CODES } from '@/types'

function line(overrides: Partial<LineItem> = {}): LineItem {
  return {
    id: 'line-1',
    description: 'Workshop',
    quantityMilli: 1000,
    unitPriceMinor: 10000,
    taxBasisPoints: 0,
    discount: null,
    ...overrides,
  }
}

function input(overrides: Partial<InvoiceCalculationInput> = {}): InvoiceCalculationInput {
  return {
    lineItems: [line()],
    discount: null,
    ...overrides,
  }
}

function expectOk(result: ReturnType<typeof calculateInvoice>) {
  expect(result.ok).toBe(true)
  if (!result.ok) {
    throw new Error(result.issues.map((issue) => issue.message).join(' '))
  }
  return result.value
}

describe('calculateInvoice', () => {
  it('calculates a single line with tax', () => {
    const value = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ quantityMilli: 2000, unitPriceMinor: 15000, taxBasisPoints: 1000 })],
        }),
      ),
    )

    expect(value.lines[0]).toEqual({
      lineItemId: 'line-1',
      extensionMinor: 30000,
      discountMinor: 0,
      netMinor: 30000,
      taxMinor: 3000,
      totalMinor: 33000,
    })
    expect(value.subtotalMinor).toBe(30000)
    expect(value.taxTotalMinor).toBe(3000)
    expect(value.totalMinor).toBe(33000)
  })

  it('sums multiple line items', () => {
    const value = expectOk(
      calculateInvoice(
        input({
          lineItems: [
            line({ id: 'a', quantityMilli: 1000, unitPriceMinor: 120000, taxBasisPoints: 1000 }),
            line({ id: 'b', quantityMilli: 6000, unitPriceMinor: 15000, taxBasisPoints: 1000 }),
          ],
        }),
      ),
    )

    expect(value.subtotalMinor).toBe(210000)
    expect(value.taxTotalMinor).toBe(21000)
    expect(value.totalMinor).toBe(231000)
    expect(value.lines).toHaveLength(2)
  })

  it('keeps quantity and price precision in minor units', () => {
    const value = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ quantityMilli: 1500, unitPriceMinor: 1999, taxBasisPoints: 0 })],
        }),
      ),
    )

    expect(value.lines[0]?.extensionMinor).toBe(2999)
    expect(value.totalMinor).toBe(2999)
  })

  it('applies percentage and fixed line discounts before tax', () => {
    const percentage = expectOk(
      calculateInvoice(
        input({
          lineItems: [
            line({
              unitPriceMinor: 10000,
              taxBasisPoints: 1000,
              discount: { type: 'percentage', basisPoints: 1000 },
            }),
          ],
        }),
      ),
    )

    expect(percentage.lines[0]?.discountMinor).toBe(1000)
    expect(percentage.lines[0]?.netMinor).toBe(9000)
    expect(percentage.lines[0]?.taxMinor).toBe(900)
    expect(percentage.lineDiscountTotalMinor).toBe(1000)
    expect(percentage.totalMinor).toBe(9900)

    const fixed = expectOk(
      calculateInvoice(
        input({
          lineItems: [
            line({
              unitPriceMinor: 10000,
              taxBasisPoints: 1000,
              discount: { type: 'fixed', amountMinor: 2500 },
            }),
          ],
        }),
      ),
    )

    expect(fixed.lines[0]?.discountMinor).toBe(2500)
    expect(fixed.lines[0]?.netMinor).toBe(7500)
    expect(fixed.lines[0]?.taxMinor).toBe(750)
    expect(fixed.totalMinor).toBe(8250)
  })

  it('applies an invoice discount before tax and reduces tax by the remaining-subtotal ratio', () => {
    const value = expectOk(
      calculateInvoice(
        input({
          lineItems: [
            line({ id: 'a', unitPriceMinor: 10000, taxBasisPoints: 1000 }),
            line({ id: 'b', unitPriceMinor: 10000, taxBasisPoints: 2000 }),
          ],
          discount: { type: 'percentage', basisPoints: 5000 },
        }),
      ),
    )

    expect(value.subtotalMinor).toBe(20000)
    expect(value.invoiceDiscountMinor).toBe(10000)
    expect(value.taxTotalMinor).toBe(1500)
    expect(value.totalMinor).toBe(11500)
    expect(value.totalMinor).toBe(value.subtotalMinor - value.invoiceDiscountMinor + value.taxTotalMinor)
  })

  it('rounds half away from zero at each calculation step', () => {
    expect(divRoundHalfAwayFromZero(1n, 2n)).toBe(1n)
    expect(divRoundHalfAwayFromZero(1n, 3n)).toBe(0n)

    const halfMinor = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ quantityMilli: 1, unitPriceMinor: 500, taxBasisPoints: 0 })],
        }),
      ),
    )
    expect(halfMinor.lines[0]?.extensionMinor).toBe(1)

    const taxHalf = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ unitPriceMinor: 1, taxBasisPoints: 5000 })],
        }),
      ),
    )
    expect(taxHalf.lines[0]?.taxMinor).toBe(1)
  })

  it('allows zero quantity, zero price, and a zero subtotal', () => {
    const zeroQuantity = expectOk(
      calculateInvoice(input({ lineItems: [line({ quantityMilli: 0, unitPriceMinor: 5000, taxBasisPoints: 1000 })] })),
    )
    expect(zeroQuantity.totalMinor).toBe(0)

    const zeroPrice = expectOk(
      calculateInvoice(input({ lineItems: [line({ quantityMilli: 3000, unitPriceMinor: 0, taxBasisPoints: 1000 })] })),
    )
    expect(zeroPrice.totalMinor).toBe(0)

    const zeroSubtotal = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ quantityMilli: 0, unitPriceMinor: 0, taxBasisPoints: 2000 })],
          discount: { type: 'percentage', basisPoints: 1000 },
        }),
      ),
    )
    expect(zeroSubtotal.subtotalMinor).toBe(0)
    expect(zeroSubtotal.taxTotalMinor).toBe(0)
    expect(zeroSubtotal.totalMinor).toBe(0)
  })

  it('accepts a maximum valid discount and rejects a discount that exceeds the eligible amount', () => {
    const maxLine = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ unitPriceMinor: 8000, discount: { type: 'fixed', amountMinor: 8000 } })],
        }),
      ),
    )
    expect(maxLine.lines[0]?.netMinor).toBe(0)
    expect(maxLine.totalMinor).toBe(0)

    const overLine = calculateInvoice(
      input({
        lineItems: [line({ unitPriceMinor: 8000, discount: { type: 'fixed', amountMinor: 8001 } })],
      }),
    )
    expect(overLine.ok).toBe(false)
    if (!overLine.ok) {
      expect(overLine.issues[0]?.message).toBe('Line discount cannot exceed the line amount.')
    }

    const maxInvoice = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ unitPriceMinor: 8000, taxBasisPoints: 1000 })],
          discount: { type: 'fixed', amountMinor: 8000 },
        }),
      ),
    )
    expect(maxInvoice.invoiceDiscountMinor).toBe(8000)
    expect(maxInvoice.taxTotalMinor).toBe(0)
    expect(maxInvoice.totalMinor).toBe(0)

    const overInvoice = calculateInvoice(
      input({
        lineItems: [line({ unitPriceMinor: 8000 })],
        discount: { type: 'fixed', amountMinor: 8001 },
      }),
    )
    expect(overInvoice.ok).toBe(false)
    if (!overInvoice.ok) {
      expect(overInvoice.issues[0]?.message).toBe('Invoice discount cannot exceed the subtotal.')
    }
  })

  it('rejects negative values and invalid percentages', () => {
    const negativeQuantity = calculateInvoice(input({ lineItems: [line({ quantityMilli: -1 })] }))
    const negativePrice = calculateInvoice(input({ lineItems: [line({ unitPriceMinor: -5 })] }))
    const invalidTax = calculateInvoice(input({ lineItems: [line({ taxBasisPoints: 10001 })] }))
    const invalidRate = calculateInvoice(
      input({ lineItems: [line({ discount: { type: 'percentage', basisPoints: 10001 } })] }),
    )
    const negativeDiscount = calculateInvoice(
      input({ discount: { type: 'fixed', amountMinor: -1 } }),
    )

    expect(negativeQuantity.ok).toBe(false)
    expect(negativePrice.ok).toBe(false)
    expect(invalidTax.ok).toBe(false)
    expect(invalidRate.ok).toBe(false)
    expect(negativeDiscount.ok).toBe(false)
  })

  it('uses the same integer totals for every supported currency', () => {
    const value = expectOk(
      calculateInvoice(
        input({
          lineItems: [line({ quantityMilli: 2500, unitPriceMinor: 1999, taxBasisPoints: 750 })],
        }),
      ),
    )

    for (const currency of CURRENCY_CODES) {
      expect(formatMoney(value.totalMinor, currency, 'en-US')).toMatch(/\d/)
    }

    expect(value.lines[0]?.extensionMinor).toBe(4998)
    expect(value.lines[0]?.taxMinor).toBe(375)
    expect(value.totalMinor).toBe(5373)
  })

  it('reconciles line totals with the invoice total after an invoice discount', () => {
    const value = expectOk(
      calculateInvoice(
        input({
          lineItems: [
            line({
              id: 'a',
              quantityMilli: 2000,
              unitPriceMinor: 5000,
              taxBasisPoints: 1000,
              discount: { type: 'percentage', basisPoints: 1000 },
            }),
            line({
              id: 'b',
              quantityMilli: 1000,
              unitPriceMinor: 3000,
              taxBasisPoints: 500,
              discount: { type: 'fixed', amountMinor: 500 },
            }),
          ],
          discount: { type: 'fixed', amountMinor: 1000 },
        }),
      ),
    )

    const lineNet = value.lines.reduce((sum, item) => sum + item.netMinor, 0)
    const lineTax = value.lines.reduce((sum, item) => sum + item.taxMinor, 0)
    const lineDiscount = value.lines.reduce((sum, item) => sum + item.discountMinor, 0)

    expect(value.subtotalMinor).toBe(lineNet)
    expect(value.lineDiscountTotalMinor).toBe(lineDiscount)
    expect(lineTax).toBe(1025)
    expect(value.subtotalMinor).toBe(11500)
    expect(value.invoiceDiscountMinor).toBe(1000)
    expect(value.taxTotalMinor).toBe(936)
    expect(value.totalMinor).toBe(11436)
    expect(value.totalMinor).toBe(value.subtotalMinor - value.invoiceDiscountMinor + value.taxTotalMinor)
  })
})

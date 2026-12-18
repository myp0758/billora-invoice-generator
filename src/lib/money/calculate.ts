import type { Discount, InvoiceCalculation, LineItem, LineItemCalculation } from '@/types'
import {
  BASIS_POINT_SCALE,
  MAX_AMOUNT_MINOR,
  MAX_BASIS_POINTS,
  MAX_QUANTITY_MILLI,
  MIN_BASIS_POINTS,
  QUANTITY_SCALE,
} from './scales.ts'
import { divRoundHalfAwayFromZero, toSafeMinorUnits } from './round.ts'

export type CalculationIssue = {
  code: string
  message: string
  lineItemId?: string
}

export type CalculationResult =
  | { ok: true; value: InvoiceCalculation }
  | { ok: false; issues: CalculationIssue[] }

export type InvoiceCalculationInput = {
  lineItems: LineItem[]
  discount: Discount | null
}

function isIntegerInRange(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}

function percentOf(amountMinor: number, basisPoints: number): number {
  return toSafeMinorUnits(
    divRoundHalfAwayFromZero(BigInt(amountMinor) * BigInt(basisPoints), BigInt(BASIS_POINT_SCALE)),
  )
}

function extensionOf(quantityMilli: number, unitPriceMinor: number): number {
  return toSafeMinorUnits(
    divRoundHalfAwayFromZero(BigInt(quantityMilli) * BigInt(unitPriceMinor), BigInt(QUANTITY_SCALE)),
  )
}

function validateDiscount(
  discount: Discount | null,
  eligibleMinor: number,
  scope: 'line' | 'invoice',
  lineItemId?: string,
): CalculationIssue | null {
  if (discount === null) {
    return null
  }

  if (discount.type === 'percentage') {
    if (!isIntegerInRange(discount.basisPoints, MIN_BASIS_POINTS, MAX_BASIS_POINTS)) {
      return {
        code: 'invalid-discount-rate',
        message:
          scope === 'line'
            ? 'Line discount must be between 0 and 100%.'
            : 'Invoice discount must be between 0 and 100%.',
        lineItemId,
      }
    }

    return null
  }

  if (!isIntegerInRange(discount.amountMinor, 0, MAX_AMOUNT_MINOR)) {
    return {
      code: 'invalid-discount-amount',
      message:
        scope === 'line'
          ? 'Line discount cannot be negative.'
          : 'Invoice discount cannot be negative.',
      lineItemId,
    }
  }

  if (discount.amountMinor > eligibleMinor) {
    return {
      code: 'discount-exceeds-amount',
      message:
        scope === 'line'
          ? 'Line discount cannot exceed the line amount.'
          : 'Invoice discount cannot exceed the subtotal.',
      lineItemId,
    }
  }

  return null
}

function discountAmount(discount: Discount | null, eligibleMinor: number): number {
  if (discount === null) {
    return 0
  }

  if (discount.type === 'percentage') {
    return percentOf(eligibleMinor, discount.basisPoints)
  }

  return discount.amountMinor
}

function calculateLine(item: LineItem): { line?: LineItemCalculation; issues: CalculationIssue[] } {
  const issues: CalculationIssue[] = []

  if (!isIntegerInRange(item.quantityMilli, 0, MAX_QUANTITY_MILLI)) {
    issues.push({
      code: 'invalid-quantity',
      message: 'Quantity must be a non-negative value within the allowed range.',
      lineItemId: item.id,
    })
  }

  if (!isIntegerInRange(item.unitPriceMinor, 0, MAX_AMOUNT_MINOR)) {
    issues.push({
      code: 'invalid-price',
      message: 'Unit price must be a non-negative value within the allowed range.',
      lineItemId: item.id,
    })
  }

  if (!isIntegerInRange(item.taxBasisPoints, MIN_BASIS_POINTS, MAX_BASIS_POINTS)) {
    issues.push({
      code: 'invalid-tax',
      message: 'Tax must be between 0 and 100%.',
      lineItemId: item.id,
    })
  }

  if (issues.length > 0) {
    return { issues }
  }

  const extensionMinor = extensionOf(item.quantityMilli, item.unitPriceMinor)
  const discountIssue = validateDiscount(item.discount, extensionMinor, 'line', item.id)

  if (discountIssue) {
    return { issues: [discountIssue] }
  }

  const discountMinor = discountAmount(item.discount, extensionMinor)
  const netMinor = extensionMinor - discountMinor
  const taxMinor = percentOf(netMinor, item.taxBasisPoints)

  return {
    issues: [],
    line: {
      lineItemId: item.id,
      extensionMinor,
      discountMinor,
      netMinor,
      taxMinor,
      totalMinor: netMinor + taxMinor,
    },
  }
}

/**
 * Authoritative invoice totals.
 * `taxTotalMinor` is the tax after the invoice-level discount ratio, so
 * total = subtotal − invoice discount + tax total.
 */
export function calculateInvoice(input: InvoiceCalculationInput): CalculationResult {
  const issues: CalculationIssue[] = []
  const lines: LineItemCalculation[] = []

  for (const item of input.lineItems) {
    const result = calculateLine(item)
    issues.push(...result.issues)

    if (result.line) {
      lines.push(result.line)
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues }
  }

  const subtotalMinor = lines.reduce((sum, line) => sum + line.netMinor, 0)
  const lineDiscountTotalMinor = lines.reduce((sum, line) => sum + line.discountMinor, 0)
  const unadjustedTaxMinor = lines.reduce((sum, line) => sum + line.taxMinor, 0)
  const invoiceDiscountIssue = validateDiscount(input.discount, subtotalMinor, 'invoice')

  if (invoiceDiscountIssue) {
    return { ok: false, issues: [invoiceDiscountIssue] }
  }

  const invoiceDiscountMinor = discountAmount(input.discount, subtotalMinor)
  const taxableMinor = subtotalMinor - invoiceDiscountMinor
  const taxTotalMinor =
    subtotalMinor === 0
      ? 0
      : toSafeMinorUnits(
          divRoundHalfAwayFromZero(BigInt(unadjustedTaxMinor) * BigInt(taxableMinor), BigInt(subtotalMinor)),
        )

  return {
    ok: true,
    value: {
      lines,
      subtotalMinor,
      lineDiscountTotalMinor,
      invoiceDiscountMinor,
      taxTotalMinor,
      totalMinor: taxableMinor + taxTotalMinor,
    },
  }
}

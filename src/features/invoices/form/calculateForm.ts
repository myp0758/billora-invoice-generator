import {
  calculateInvoice,
  MAX_AMOUNT_MINOR,
  MAX_BASIS_POINTS,
  MAX_QUANTITY_MILLI,
  type CalculationResult,
} from '@/lib/money'
import { parseScaledDecimal } from '@/schemas/parseScaledDecimal'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import type { Discount, LineItem } from '@/types'

export type FormCalculationState =
  | { status: 'incomplete'; message: string }
  | { status: 'invalid'; message: string }
  | { status: 'ready'; result: Extract<CalculationResult, { ok: true }> }

function parseDiscount(
  type: InvoiceFormValues['invoiceDiscountType'],
  value: string,
): Discount | null | 'incomplete' | 'invalid' {
  if (type === 'none') {
    return null
  }

  if (value.trim() === '') {
    return 'incomplete'
  }

  if (type === 'percentage') {
    const parsed = parseScaledDecimal(value, 2, MAX_BASIS_POINTS)
    return parsed.ok ? { type: 'percentage', basisPoints: parsed.value } : 'invalid'
  }

  const parsed = parseScaledDecimal(value, 2, MAX_AMOUNT_MINOR)
  return parsed.ok ? { type: 'fixed', amountMinor: parsed.value } : 'invalid'
}

function parseLine(item: InvoiceFormValues['lineItems'][number]): LineItem | 'incomplete' | 'invalid' {
  if (item.quantity.trim() === '' || item.unitPrice.trim() === '' || item.taxPercent.trim() === '') {
    return 'incomplete'
  }

  const quantity = parseScaledDecimal(item.quantity, 3, MAX_QUANTITY_MILLI)
  const unitPrice = parseScaledDecimal(item.unitPrice, 2, MAX_AMOUNT_MINOR)
  const tax = parseScaledDecimal(item.taxPercent, 2, MAX_BASIS_POINTS)
  const discount = parseDiscount(item.discountType, item.discountValue)

  if (!quantity.ok || !unitPrice.ok || !tax.ok || discount === 'invalid') {
    return 'invalid'
  }

  if (discount === 'incomplete') {
    return 'incomplete'
  }

  return {
    id: item.id,
    description: item.description,
    quantityMilli: quantity.value,
    unitPriceMinor: unitPrice.value,
    taxBasisPoints: tax.value,
    discount,
  }
}

/**
 * Live totals use the calculation engine.
 * Incomplete or invalid money fields do not produce a displayed total.
 */
export function calculateFormTotals(values: InvoiceFormValues): FormCalculationState {
  const lineItems: LineItem[] = []

  for (const item of values.lineItems) {
    const parsed = parseLine(item)

    if (parsed === 'incomplete') {
      return {
        status: 'incomplete',
        message: 'Enter a quantity and unit price on every line to see totals.',
      }
    }

    if (parsed === 'invalid') {
      return {
        status: 'invalid',
        message: 'Fix the highlighted quantity, price, tax, or discount values to see totals.',
      }
    }

    lineItems.push(parsed)
  }

  const invoiceDiscount = parseDiscount(values.invoiceDiscountType, values.invoiceDiscountValue)

  if (invoiceDiscount === 'incomplete') {
    return {
      status: 'incomplete',
      message: 'Enter the invoice discount to see totals.',
    }
  }

  if (invoiceDiscount === 'invalid') {
    return {
      status: 'invalid',
      message: 'Fix the invoice discount to see totals.',
    }
  }

  const result = calculateInvoice({
    lineItems,
    discount: invoiceDiscount,
  })

  if (!result.ok) {
    return {
      status: 'invalid',
      message: result.issues[0]?.message ?? 'Totals cannot be calculated from the current values.',
    }
  }

  return { status: 'ready', result }
}

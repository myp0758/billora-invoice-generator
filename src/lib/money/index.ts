/**
 * Integer scales, formatting, and the authoritative calculation engine.
 * Components consume these results. They do not reimplement totals.
 */
export {
  BASIS_POINT_SCALE,
  MAX_AMOUNT_MINOR,
  MAX_BASIS_POINTS,
  MAX_QUANTITY_MILLI,
  MIN_BASIS_POINTS,
  MINOR_UNIT_FACTOR,
  QUANTITY_SCALE,
} from './scales.ts'

export { calculateInvoice } from './calculate.ts'
export type { CalculationIssue, CalculationResult, InvoiceCalculationInput } from './calculate.ts'
export { formatInvoiceDate, formatMoney, formatQuantity } from './format.ts'
export { divRoundHalfAwayFromZero } from './round.ts'

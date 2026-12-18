/** Minor units per major unit. 100 means two decimal places. */
export const MINOR_UNIT_FACTOR = 100

/** Quantities are integers with three decimal places. 1.250 is stored as 1250. */
export const QUANTITY_SCALE = 1000

/** 100% expressed in basis points. 1 basis point = 0.01%. */
export const BASIS_POINT_SCALE = 10_000

export const MIN_BASIS_POINTS = 0
export const MAX_BASIS_POINTS = BASIS_POINT_SCALE

/**
 * Largest accepted money amount, in minor units.
 * 999,999,999,999 minor units is 9,999,999,999.99 in a two-decimal currency,
 * which is inside Number.MAX_SAFE_INTEGER.
 */
export const MAX_AMOUNT_MINOR = 999_999_999_999

/** Largest accepted quantity: 1,000,000.000. */
export const MAX_QUANTITY_MILLI = 1_000_000 * QUANTITY_SCALE

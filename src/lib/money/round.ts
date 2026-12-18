/**
 * Divide and round half away from zero.
 * Financial steps use this instead of binary floating-point rounding.
 */
export function divRoundHalfAwayFromZero(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new Error('Division denominator must be positive.')
  }

  const negative = numerator < 0n
  const absolute = negative ? -numerator : numerator
  const quotient = absolute / denominator
  const remainder = absolute % denominator
  const rounded = remainder * 2n >= denominator ? quotient + 1n : quotient

  return negative ? -rounded : rounded
}

export function toSafeMinorUnits(value: bigint): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new Error('Calculated amount is outside the safe integer range.')
  }

  return Number(value)
}

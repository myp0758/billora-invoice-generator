/**
 * Turns a decimal string into a scaled integer.
 * This is input normalization for the domain contracts. It does not calculate invoice totals.
 */

export type ScaledDecimalFailure = 'empty' | 'negative' | 'invalid' | 'decimals' | 'too-large'

export type ScaledDecimalResult =
  | { ok: true; value: number }
  | { ok: false; reason: ScaledDecimalFailure }

export function parseScaledDecimal(
  raw: string,
  decimalPlaces: number,
  max: number,
): ScaledDecimalResult {
  const value = raw.trim()

  if (value === '') {
    return { ok: false, reason: 'empty' }
  }

  if (value.startsWith('-')) {
    return { ok: false, reason: 'negative' }
  }

  if (!/^\d+(\.\d+)?$/.test(value)) {
    return { ok: false, reason: 'invalid' }
  }

  const [wholePart = '0', fractionPart = ''] = value.split('.')

  if (fractionPart.length > decimalPlaces) {
    return { ok: false, reason: 'decimals' }
  }

  const whole = Number(wholePart)
  const fraction = Number(fractionPart.padEnd(decimalPlaces, '0') || '0')
  const scale = 10 ** decimalPlaces

  if (!Number.isSafeInteger(whole) || whole > Math.floor(max / scale)) {
    return { ok: false, reason: 'too-large' }
  }

  const scaled = whole * scale + fraction

  if (!Number.isSafeInteger(scaled) || scaled > max) {
    return { ok: false, reason: 'too-large' }
  }

  return { ok: true, value: scaled }
}

export function requireScaledDecimal(raw: string, decimalPlaces: number, max: number): number {
  const parsed = parseScaledDecimal(raw, decimalPlaces, max)

  if (!parsed.ok) {
    throw new Error('Invoice form values were not valid.')
  }

  return parsed.value
}

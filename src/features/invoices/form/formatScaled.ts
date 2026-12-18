/**
 * Turns a stored integer scale back into the decimal string the form edits.
 * This is display mapping. It does not calculate totals.
 */
export function formatScaled(value: number, scale: number): string {
  const negative = value < 0
  const absolute = Math.abs(value)
  const whole = Math.trunc(absolute / scale)
  const fractionWidth = String(scale).length - 1
  const fraction = String(absolute % scale)
    .padStart(fractionWidth, '0')
    .replace(/0+$/, '')
  const text = fraction === '' ? String(whole) : `${whole}.${fraction}`
  return negative ? `-${text}` : text
}

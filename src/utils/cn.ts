/** Joins class names. Falsy entries are dropped. No dependency required. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

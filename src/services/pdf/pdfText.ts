/** jsPDF standard fonts cannot draw every Intl space or symbol variant. */
export function pdfSafeText(value: string): string {
  return value.replace(/\u00a0/g, ' ').replace(/\u202f/g, ' ').replace(/\u2011/g, '-')
}

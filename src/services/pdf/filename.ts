export function invoicePdfFilename(invoiceNumber: string): string {
  const sanitized = invoiceNumber
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `billora-invoice-${sanitized === '' ? 'invoice' : sanitized}.pdf`
}

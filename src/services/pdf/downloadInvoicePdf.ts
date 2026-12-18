import type { Invoice } from '@/types'
import { invoicePdfFilename } from './filename.ts'

export async function downloadInvoicePdf(invoice: Invoice): Promise<string> {
  try {
    const { renderInvoicePdf } = await import('./renderInvoicePdf.ts')
    const doc = renderInvoicePdf(invoice)
    const filename = invoicePdfFilename(invoice.number)
    doc.save(filename)
    return filename
  } catch (error) {
    const message = error instanceof Error ? error.message.trim() : ''
    if (message.length > 0 && message.length < 240 && !message.includes('\n')) {
      throw new Error(message)
    }

    throw new Error('The PDF could not be created. Check the invoice and try again.')
  }
}

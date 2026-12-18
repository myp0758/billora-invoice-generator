import type { TemplateId } from '@/types'
import { MinimalInvoice } from './previews/MinimalInvoice'
import { ModernInvoice } from './previews/ModernInvoice'
import { ProfessionalInvoice } from './previews/ProfessionalInvoice'
import type { PreviewDensity } from './sampleInvoice'

type InvoicePreviewProps = {
  template: TemplateId
  density?: PreviewDensity
}

export function InvoicePreview({ template, density = 'comfortable' }: InvoicePreviewProps) {
  if (template === 'minimal') {
    return <MinimalInvoice density={density} />
  }

  if (template === 'professional') {
    return <ProfessionalInvoice density={density} />
  }

  return <ModernInvoice density={density} />
}

import type { LiveInvoiceModel } from './liveInvoiceModel'
import { MinimalLiveInvoice } from './MinimalLiveInvoice'
import { ModernLiveInvoice } from './ModernLiveInvoice'
import { ProfessionalLiveInvoice } from './ProfessionalLiveInvoice'

export function LiveInvoicePreview({ model }: { model: LiveInvoiceModel }) {
  if (model.templateId === 'minimal') {
    return <MinimalLiveInvoice model={model} />
  }

  if (model.templateId === 'modern') {
    return <ModernLiveInvoice model={model} />
  }

  return <ProfessionalLiveInvoice model={model} />
}

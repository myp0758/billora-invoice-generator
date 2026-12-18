import { useFormContext, useWatch } from 'react-hook-form'
import { LiveInvoicePreview } from '@/features/templates/live/LiveInvoicePreview'
import { buildLiveInvoiceModel } from '@/features/templates/live/liveInvoiceModel'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { calculateFormTotals } from './form/calculateForm'
import { InvoiceTotalsPanel } from './InvoiceTotalsPanel'
import { TemplateSelector } from './TemplateSelector'

function useLiveInvoice() {
  const { control } = useFormContext<InvoiceFormValues>()
  const values = useWatch({
    control,
    compute: (formValues) => formValues,
  })
  const calculation = calculateFormTotals(values)

  return {
    values,
    calculation,
    preview: buildLiveInvoiceModel(values, calculation),
  }
}

export function InvoiceTotalsLive() {
  const { values, calculation } = useLiveInvoice()
  return <InvoiceTotalsPanel currency={values.currency} state={calculation} />
}

export function InvoicePreviewAside() {
  const { preview } = useLiveInvoice()

  return (
    <aside className="grid gap-4 xl:sticky xl:top-20">
      <TemplateSelector />
      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-sheet">
        <LiveInvoicePreview model={preview} />
      </div>
    </aside>
  )
}

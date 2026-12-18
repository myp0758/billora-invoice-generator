import { InvoiceLinesTable, InvoiceLogo, InvoiceNotes, InvoiceTotalsBlock } from './InvoiceDocumentParts'
import type { LiveInvoiceModel } from './liveInvoiceModel'

export function ProfessionalLiveInvoice({ model }: { model: LiveInvoiceModel }) {
  return (
    <article className="bg-surface text-sm leading-5 text-ink">
      <header className="bg-ink p-6 text-surface sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <InvoiceLogo model={model} />
            <p className="text-[11px] tracking-[0.16em] text-surface/70 uppercase">From</p>
            <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] break-words">{model.businessName}</p>
            <p className="mt-2 break-words text-surface/75">{model.businessLines.join(' · ')}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] tracking-[0.16em] text-surface/70 uppercase">Invoice</p>
            <p className="mt-1 text-xl font-semibold tracking-[-0.03em] break-words">{model.number}</p>
            <p className="mt-3 text-surface/75">Issued {model.issueDateLabel}</p>
            <p className="text-surface/75">Due {model.dueDateLabel}</p>
          </div>
        </div>
      </header>

      <div className="p-6 sm:p-8">
        <div className="grid gap-4 border-b border-line pb-5 sm:grid-cols-2">
          <p className="min-w-0">
            <span className="block text-[11px] tracking-[0.16em] text-ink-muted uppercase">Bill to</span>
            <span className="mt-1 block font-medium break-words">{model.clientName}</span>
            <span className="mt-1 block break-words text-ink-muted">{model.clientLines.join(', ')}</span>
          </p>
          <p className="sm:text-right">
            <span className="block text-[11px] tracking-[0.16em] text-ink-muted uppercase">Currency</span>
            <span className="mt-1 block font-medium">{model.currency}</span>
          </p>
        </div>

        <InvoiceLinesTable model={model} />

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:justify-between">
          <InvoiceNotes model={model} />
          <div className="border border-line bg-paper px-4 py-3">
            <InvoiceTotalsBlock model={model} />
          </div>
        </div>
      </div>
    </article>
  )
}

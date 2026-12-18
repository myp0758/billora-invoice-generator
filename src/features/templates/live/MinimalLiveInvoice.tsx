import { InvoiceLinesTable, InvoiceLogo, InvoiceNotes, InvoiceTotalsBlock } from './InvoiceDocumentParts'
import type { LiveInvoiceModel } from './liveInvoiceModel'

export function MinimalLiveInvoice({ model }: { model: LiveInvoiceModel }) {
  return (
    <article className="bg-surface p-6 text-sm leading-5 text-ink sm:p-8">
      <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <InvoiceLogo model={model} />
          <p className="text-2xl font-semibold tracking-[-0.03em] break-words">{model.businessName}</p>
          <p className="mt-2 break-words text-ink-muted">{model.businessLines.join(' · ')}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-[11px] tracking-[0.16em] text-ink-muted uppercase">Invoice</p>
          <p className="mt-1 font-medium break-words">{model.number}</p>
        </div>
      </header>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <p className="min-w-0">
          <span className="block text-[11px] tracking-[0.16em] text-ink-muted uppercase">Bill to</span>
          <span className="mt-1 block font-medium break-words">{model.clientName}</span>
          <span className="mt-1 block break-words text-ink-muted">{model.clientLines.join(', ')}</span>
        </p>
        <dl className="grid grid-cols-2 gap-2 sm:justify-self-end sm:text-right">
          <dt className="text-ink-muted">Issued</dt>
          <dd>{model.issueDateLabel}</dd>
          <dt className="text-ink-muted">Due</dt>
          <dd>{model.dueDateLabel}</dd>
          <dt className="text-ink-muted">Currency</dt>
          <dd>{model.currency}</dd>
        </dl>
      </div>

      <InvoiceLinesTable model={model} />

      <footer className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <InvoiceNotes model={model} />
        <InvoiceTotalsBlock model={model} />
      </footer>
    </article>
  )
}

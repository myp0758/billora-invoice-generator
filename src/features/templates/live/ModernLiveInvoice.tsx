import { InvoiceLogo, InvoiceNotes, InvoiceTotalsBlock } from './InvoiceDocumentParts'
import type { LiveInvoiceModel } from './liveInvoiceModel'

export function ModernLiveInvoice({ model }: { model: LiveInvoiceModel }) {
  return (
    <article className="border-l-4 border-l-accent bg-surface text-sm leading-5 text-ink">
      <header className="flex flex-col gap-4 p-6 pb-4 sm:flex-row sm:items-end sm:justify-between sm:p-8 sm:pb-4">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.16em] text-accent uppercase">Invoice {model.number}</p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] break-words">{model.clientName}</p>
          <p className="mt-1 break-words text-ink-muted">{model.clientLines.join(' · ')}</p>
        </div>
        <dl className="sm:text-right">
          <dt className="text-ink-muted">Issued</dt>
          <dd>{model.issueDateLabel}</dd>
          <dt className="mt-2 text-ink-muted">Due</dt>
          <dd>{model.dueDateLabel}</dd>
        </dl>
      </header>

      <div className="border-t border-line p-6 sm:p-8">
        <InvoiceLogo model={model} />
        <p className="text-[11px] tracking-[0.16em] text-ink-muted uppercase">Prepared by</p>
        <p className="mt-1 font-medium break-words">{model.businessName}</p>
        <p className="break-words text-ink-muted">{model.businessLines.join(' · ')}</p>

        <ul className="mt-6 divide-y divide-line border-y border-line">
          {model.lines.map((line) => (
            <li key={line.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{line.description}</p>
                <p className="text-ink-muted">
                  {line.quantityLabel} × {line.unitPriceLabel}
                </p>
              </div>
              <p className="font-medium tabular-nums whitespace-nowrap">{line.amountLabel}</p>
            </li>
          ))}
        </ul>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <InvoiceNotes model={model} />
          <div className="sm:justify-self-end">
            <InvoiceTotalsBlock model={model} />
          </div>
        </div>
      </div>

      <footer className="flex items-end justify-end bg-ink px-6 py-4 text-surface">
        <p className="sm:text-right">
          <span className="block text-[11px] tracking-[0.16em] text-surface/70 uppercase">{model.currency} total</span>
          <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">
            {model.totals?.total ?? '—'}
          </span>
        </p>
      </footer>
    </article>
  )
}

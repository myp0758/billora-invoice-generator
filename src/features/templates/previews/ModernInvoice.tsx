import { sampleInvoice, type PreviewDensity } from '../sampleInvoice'
import { previewTone } from '../previewDensity'

type ModernInvoiceProps = {
  density: PreviewDensity
}

export function ModernInvoice({ density }: ModernInvoiceProps) {
  const tone = previewTone(density)

  return (
    <article className={`border-l-4 border-l-accent bg-surface text-ink ${tone.body}`}>
      <header className={`flex items-end justify-between gap-4 ${tone.pad} pb-4`}>
        <div>
          <p className={`whitespace-nowrap text-accent ${tone.label}`}>Invoice {sampleInvoice.number}</p>
          <p className={`mt-2 font-semibold tracking-[-0.03em] text-ink ${tone.title}`}>{sampleInvoice.clientName}</p>
          <p className="mt-1 text-ink-muted">{sampleInvoice.clientLines.join(' · ')}</p>
        </div>
        <dl className="text-right">
          <dt className="text-ink-muted">Issued</dt>
          <dd>{sampleInvoice.issueDate}</dd>
          <dt className="mt-2 text-ink-muted">Due</dt>
          <dd>{sampleInvoice.dueDate}</dd>
        </dl>
      </header>

      <div className={`border-t border-line ${tone.pad}`}>
        <p className={tone.label}>Prepared by</p>
        <p className="mt-1 font-medium">{sampleInvoice.businessName}</p>
        <p className="text-ink-muted">{sampleInvoice.businessLines.join(' · ')}</p>

        <ul className="mt-6 divide-y divide-line border-y border-line">
          {sampleInvoice.lines.map((line) => (
            <li key={line.description} className="flex items-start justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{line.description}</p>
                <p className="text-ink-muted">
                  {line.detail} · {line.quantity} × {line.price}
                </p>
              </div>
              <p className="font-medium tabular-nums whitespace-nowrap">{line.amount}</p>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex justify-end gap-8 text-ink-muted">
          <p>Subtotal {sampleInvoice.subtotal}</p>
          <p>
            {sampleInvoice.taxLabel} {sampleInvoice.tax}
          </p>
        </div>
      </div>

      <footer className="flex items-end justify-between gap-4 bg-ink px-4 py-4 text-surface sm:px-6">
        <p className="max-w-[14rem] text-surface/75">{sampleInvoice.notes}</p>
        <p>
          <span className={`block text-surface/70 ${tone.label}`}>{sampleInvoice.currency} total</span>
          <span className={`font-semibold tracking-[-0.03em] tabular-nums ${tone.total}`}>{sampleInvoice.total}</span>
        </p>
      </footer>
    </article>
  )
}

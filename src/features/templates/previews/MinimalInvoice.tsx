import { sampleInvoice, type PreviewDensity } from '../sampleInvoice'
import { previewTone } from '../previewDensity'

type MinimalInvoiceProps = {
  density: PreviewDensity
}

export function MinimalInvoice({ density }: MinimalInvoiceProps) {
  const tone = previewTone(density)

  return (
    <article className={`bg-surface text-ink ${tone.pad} ${tone.body}`}>
      <header className="flex items-start justify-between gap-6 border-b border-line pb-5">
        <div>
          <p className={`font-semibold tracking-[-0.03em] text-ink ${tone.title}`}>{sampleInvoice.businessName}</p>
          <p className="mt-2 text-ink-muted">{sampleInvoice.businessLines.join(' · ')}</p>
        </div>
        <div className="text-right">
          <p className={tone.label}>Invoice</p>
          <p className="mt-1 font-medium whitespace-nowrap">{sampleInvoice.number}</p>
        </div>
      </header>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <p>
          <span className={`block text-ink-muted ${tone.label}`}>Bill to</span>
          <span className="mt-1 block font-medium">{sampleInvoice.clientName}</span>
          <span className="mt-1 block text-ink-muted">{sampleInvoice.clientLines.join(', ')}</span>
        </p>
        <dl className="grid grid-cols-2 gap-2 sm:justify-self-end sm:text-right">
          <dt className="text-ink-muted">Issued</dt>
          <dd>{sampleInvoice.issueDate}</dd>
          <dt className="text-ink-muted">Due</dt>
          <dd>{sampleInvoice.dueDate}</dd>
          <dt className="text-ink-muted">Currency</dt>
          <dd>{sampleInvoice.currency}</dd>
        </dl>
      </div>

      <table className="mt-6 w-full">
        <caption className="sr-only">Sample invoice line items</caption>
        <thead>
          <tr className="border-b border-line text-left text-ink-muted">
            <th scope="col" className="py-2 font-medium">
              Description
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Qty
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Price
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {sampleInvoice.lines.map((line) => (
            <tr key={line.description} className="border-b border-line">
              <td className="py-3 pr-3">
                <span className="block font-medium">{line.description}</span>
                <span className="text-ink-muted">{line.detail}</span>
              </td>
              <td className="py-3 text-right tabular-nums">{line.quantity}</td>
              <td className="py-3 text-right tabular-nums whitespace-nowrap">{line.price}</td>
              <td className="py-3 text-right tabular-nums whitespace-nowrap">{line.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-xs text-ink-muted">{sampleInvoice.notes}</p>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:min-w-48">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd className="text-right tabular-nums">{sampleInvoice.subtotal}</dd>
          <dt className="text-ink-muted">{sampleInvoice.taxLabel}</dt>
          <dd className="text-right tabular-nums">{sampleInvoice.tax}</dd>
          <dt className="pt-2 font-medium">Total</dt>
          <dd className={`pt-2 text-right font-semibold tracking-[-0.03em] tabular-nums ${tone.total}`}>{sampleInvoice.total}</dd>
        </dl>
      </footer>
    </article>
  )
}

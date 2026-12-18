import { sampleInvoice, type PreviewDensity } from '../sampleInvoice'
import { previewTone } from '../previewDensity'

type ProfessionalInvoiceProps = {
  density: PreviewDensity
}

export function ProfessionalInvoice({ density }: ProfessionalInvoiceProps) {
  const tone = previewTone(density)

  return (
    <article className={`bg-surface text-ink ${tone.body}`}>
      <header className={`bg-ink text-surface ${tone.pad}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={tone.label}>From</p>
            <p className={`mt-1 font-semibold tracking-[-0.03em] ${tone.title}`}>{sampleInvoice.businessName}</p>
            <p className="mt-2 text-surface/75">{sampleInvoice.businessLines.join(' · ')}</p>
          </div>
          <div className="text-right">
            <p className={tone.label}>Invoice</p>
            <p className="mt-1 font-semibold tracking-[-0.03em] text-xl whitespace-nowrap">{sampleInvoice.number}</p>
            <p className="mt-3 text-surface/75">Issued {sampleInvoice.issueDate}</p>
            <p className="text-surface/75">Due {sampleInvoice.dueDate}</p>
          </div>
        </div>
      </header>

      <div className={tone.pad}>
        <div className="grid gap-4 border-b border-line pb-5 sm:grid-cols-2">
          <p>
            <span className={`block text-ink-muted ${tone.label}`}>Bill to</span>
            <span className="mt-1 block font-medium">{sampleInvoice.clientName}</span>
            <span className="mt-1 block text-ink-muted">{sampleInvoice.clientLines.join(', ')}</span>
          </p>
          <p className="sm:text-right">
            <span className={`block text-ink-muted ${tone.label}`}>Currency</span>
            <span className="mt-1 block font-medium">{sampleInvoice.currency}</span>
          </p>
        </div>

        <table className="mt-4 w-full">
          <caption className="sr-only">Sample invoice line items</caption>
          <thead>
            <tr className="bg-paper text-left text-ink-muted">
              <th scope="col" className="px-2 py-2 font-medium">
                Description
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Qty
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Price
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {sampleInvoice.lines.map((line) => (
              <tr key={line.description} className="border-b border-line">
                <td className="px-2 py-3">
                  <span className="block font-medium">{line.description}</span>
                  <span className="text-ink-muted">{line.detail}</span>
                </td>
                <td className="px-2 py-3 text-right tabular-nums">{line.quantity}</td>
                <td className="px-2 py-3 text-right tabular-nums whitespace-nowrap">{line.price}</td>
                <td className="px-2 py-3 text-right tabular-nums whitespace-nowrap">{line.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:justify-between">
          <p className="max-w-xs text-ink-muted">{sampleInvoice.notes}</p>
          <dl className="border border-line bg-paper px-4 py-3 sm:min-w-56">
            <div className="flex justify-between gap-6 py-1">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="tabular-nums">{sampleInvoice.subtotal}</dd>
            </div>
            <div className="flex justify-between gap-6 py-1">
              <dt className="text-ink-muted">{sampleInvoice.taxLabel}</dt>
              <dd className="tabular-nums">{sampleInvoice.tax}</dd>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-6 border-t border-line pt-2">
              <dt className="font-medium">Total</dt>
              <dd className={`font-semibold tracking-[-0.03em] tabular-nums ${tone.total}`}>{sampleInvoice.total}</dd>
            </div>
          </dl>
        </div>
      </div>
    </article>
  )
}

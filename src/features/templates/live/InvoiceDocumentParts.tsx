import type { LiveInvoiceModel } from './liveInvoiceModel'

export function InvoiceLogo({ model }: { model: LiveInvoiceModel }) {
  if (!model.logoDataUrl) {
    return null
  }

  return (
    <img
      src={model.logoDataUrl}
      alt=""
      className="mb-3 h-12 w-12 rounded-md object-contain"
    />
  )
}

export function InvoiceLinesTable({ model }: { model: LiveInvoiceModel }) {
  return (
    <div className="overflow-x-auto">
      <table className="mt-4 w-full min-w-[28rem]">
        <caption className="sr-only">Invoice line items</caption>
        <thead>
          <tr className="border-b border-line text-left text-ink-muted">
            <th scope="col" className="py-2 pr-3 font-medium">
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
          {model.lines.map((line) => (
            <tr key={line.id} className="border-b border-line align-top">
              <td className="py-3 pr-3">
                <span className="block break-words font-medium">{line.description}</span>
              </td>
              <td className="py-3 text-right tabular-nums">{line.quantityLabel}</td>
              <td className="py-3 text-right tabular-nums whitespace-nowrap">{line.unitPriceLabel}</td>
              <td className="py-3 text-right tabular-nums whitespace-nowrap">{line.amountLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function InvoiceTotalsBlock({ model }: { model: LiveInvoiceModel }) {
  if (!model.totals) {
    return <p className="text-sm text-ink-muted">{model.totalsMessage}</p>
  }

  return (
    <dl className="grid min-w-48 grid-cols-2 gap-x-6 gap-y-1 text-sm">
      <dt className="text-ink-muted">Subtotal</dt>
      <dd className="text-right tabular-nums">{model.totals.subtotal}</dd>
      <dt className="text-ink-muted">Line discounts</dt>
      <dd className="text-right tabular-nums">{model.totals.lineDiscounts}</dd>
      <dt className="text-ink-muted">Invoice discount</dt>
      <dd className="text-right tabular-nums">{model.totals.invoiceDiscount}</dd>
      <dt className="text-ink-muted">Tax</dt>
      <dd className="text-right tabular-nums">{model.totals.tax}</dd>
      <dt className="pt-2 font-medium">Total</dt>
      <dd className="pt-2 text-right text-lg font-semibold tracking-[-0.03em] tabular-nums">{model.totals.total}</dd>
    </dl>
  )
}

export function InvoiceNotes({ model }: { model: LiveInvoiceModel }) {
  const blocks = [
    model.notes ? { label: 'Notes', value: model.notes } : null,
    model.paymentTerms ? { label: 'Payment terms', value: model.paymentTerms } : null,
    model.paymentInstructions ? { label: 'Payment instructions', value: model.paymentInstructions } : null,
    model.terms ? { label: 'Terms', value: model.terms } : null,
  ].filter((block) => block !== null)

  if (blocks.length === 0) {
    return null
  }

  return (
    <div className="grid max-w-sm gap-3 text-sm text-ink-muted">
      {blocks.map((block) => (
        <p key={block.label} className="break-words">
          <span className="block font-medium text-ink">{block.label}</span>
          {block.value}
        </p>
      ))}
    </div>
  )
}

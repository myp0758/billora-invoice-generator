import { Card } from '@/components/ui'
import { formatMoney } from '@/lib/money'
import type { CurrencyCode } from '@/types'
import type { FormCalculationState } from './form/calculateForm'

type InvoiceTotalsPanelProps = {
  currency: CurrencyCode
  state: FormCalculationState
}

export function InvoiceTotalsPanel({ currency, state }: InvoiceTotalsPanelProps) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">Totals</h2>
      {state.status !== 'ready' ? (
        <p className="mt-3 text-sm text-ink-muted">{state.message}</p>
      ) : (
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(state.result.value.subtotalMinor, currency)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Line discounts</dt>
            <dd className="tabular-nums">{formatMoney(state.result.value.lineDiscountTotalMinor, currency)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Invoice discount</dt>
            <dd className="tabular-nums">{formatMoney(state.result.value.invoiceDiscountMinor, currency)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Tax total</dt>
            <dd className="tabular-nums">{formatMoney(state.result.value.taxTotalMinor, currency)}</dd>
          </div>
          <div className="mt-1 flex justify-between gap-4 border-t border-line pt-2 font-semibold">
            <dt>Grand total</dt>
            <dd className="tabular-nums">{formatMoney(state.result.value.totalMinor, currency)}</dd>
          </div>
        </dl>
      )}
    </Card>
  )
}

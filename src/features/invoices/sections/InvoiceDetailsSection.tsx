import { useFormContext } from 'react-hook-form'
import { Card, Input, Select, Textarea } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { CURRENCIES, CURRENCY_CODES } from '@/types'

export function InvoiceDetailsSection() {
  const {
    register,
    formState: { errors },
  } = useFormContext<InvoiceFormValues>()

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">Invoice details</h2>
      <p className="mt-1 text-sm text-ink-muted">Dates use the YYYY-MM-DD calendar format.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input
          label="Invoice number"
          error={errors.number?.message}
          {...register('number')}
        />
        <Select label="Currency" error={errors.currency?.message} {...register('currency')}>
          {CURRENCY_CODES.map((code) => (
            <option key={code} value={code}>
              {code} — {CURRENCIES[code].name}
            </option>
          ))}
        </Select>
        <Input
          label="Issue date"
          type="date"
          error={errors.issueDate?.message}
          {...register('issueDate')}
        />
        <Input
          label="Due date"
          type="date"
          error={errors.dueDate?.message}
          {...register('dueDate')}
        />
        <div className="sm:col-span-2">
          <Input
            label="Payment terms"
            hint="Optional"
            error={errors.paymentTerms?.message}
            {...register('paymentTerms')}
          />
        </div>
        <div className="sm:col-span-2">
          <Textarea
            label="Invoice notes"
            hint="Optional"
            rows={3}
            error={errors.notes?.message}
            {...register('notes')}
          />
        </div>
      </div>
    </Card>
  )
}

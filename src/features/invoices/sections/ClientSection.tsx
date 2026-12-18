import { useFormContext } from 'react-hook-form'
import { Card, Input, Textarea } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'

export function ClientSection() {
  const {
    register,
    formState: { errors },
  } = useFormContext<InvoiceFormValues>()

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">Client information</h2>
      <p className="mt-1 text-sm text-ink-muted">Who the invoice is billed to.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input
          label="Client name"
          autoComplete="name"
          error={errors.clientName?.message}
          {...register('clientName')}
        />
        <Input
          label="Client email"
          type="email"
          autoComplete="email"
          error={errors.clientEmail?.message}
          {...register('clientEmail')}
        />
        <Input
          label="Phone number"
          type="tel"
          autoComplete="tel"
          hint="Optional"
          error={errors.clientPhone?.message}
          {...register('clientPhone')}
        />
        <div className="sm:col-span-2">
          <Textarea
            label="Billing address"
            hint="Optional"
            rows={3}
            error={errors.billingAddress?.message}
            {...register('billingAddress')}
          />
        </div>
      </div>
    </Card>
  )
}

import { useFormContext, useWatch } from 'react-hook-form'
import { Card, Input, Select, Textarea } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'

export function PaymentSection() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<InvoiceFormValues>()
  const discountType = useWatch({ control, name: 'invoiceDiscountType' })

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">Discounts and payment</h2>
      <p className="mt-1 text-sm text-ink-muted">Invoice discounts apply to the subtotal before tax.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Select
          label="Invoice discount type"
          error={errors.invoiceDiscountType?.message}
          {...register('invoiceDiscountType')}
        >
          <option value="none">No discount</option>
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed amount</option>
        </Select>
        {discountType !== 'none' ? (
          <Input
            label="Invoice discount value"
            inputMode="decimal"
            hint={
              discountType === 'percentage'
                ? 'Enter a percentage from 0 to 100.'
                : 'Enter a fixed amount in the invoice currency.'
            }
            error={errors.invoiceDiscountValue?.message}
            {...register('invoiceDiscountValue')}
          />
        ) : null}
        <div className="sm:col-span-2">
          <Textarea
            label="Payment instructions"
            hint="Optional"
            rows={3}
            error={errors.paymentInstructions?.message}
            {...register('paymentInstructions')}
          />
        </div>
        <div className="sm:col-span-2">
          <Textarea
            label="Terms and conditions"
            hint="Optional"
            rows={3}
            error={errors.terms?.message}
            {...register('terms')}
          />
        </div>
      </div>
    </Card>
  )
}

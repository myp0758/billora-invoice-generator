import { useFormContext, useWatch } from 'react-hook-form'
import { Button, Input, Select } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'

type LineItemEditorProps = {
  index: number
  canRemove: boolean
  onRemove: () => void
}

export function LineItemEditor({ index, canRemove, onRemove }: LineItemEditorProps) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<InvoiceFormValues>()
  const itemNumber = index + 1
  const discountType = useWatch({
    control,
    name: `lineItems.${index}.discountType`,
  })
  const itemErrors = errors.lineItems?.[index]

  return (
    <div className="rounded-lg border border-line bg-paper p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink">Item {itemNumber}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove item ${itemNumber}`}
        >
          Remove
        </Button>
      </div>
      <input type="hidden" {...register(`lineItems.${index}.id`)} />
      <div className="mt-4 grid gap-4">
        <Input
          label={`Item ${itemNumber} description`}
          error={itemErrors?.description?.message}
          {...register(`lineItems.${index}.description`)}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label={`Item ${itemNumber} quantity`}
            inputMode="decimal"
            error={itemErrors?.quantity?.message}
            {...register(`lineItems.${index}.quantity`)}
          />
          <Input
            label={`Item ${itemNumber} unit price`}
            inputMode="decimal"
            error={itemErrors?.unitPrice?.message}
            {...register(`lineItems.${index}.unitPrice`)}
          />
          <Input
            label={`Item ${itemNumber} tax percentage`}
            inputMode="decimal"
            error={itemErrors?.taxPercent?.message}
            {...register(`lineItems.${index}.taxPercent`)}
          />
          <Select
            label={`Item ${itemNumber} discount type`}
            error={itemErrors?.discountType?.message}
            {...register(`lineItems.${index}.discountType`)}
          >
            <option value="none">No discount</option>
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed amount</option>
          </Select>
        </div>
        {discountType !== 'none' ? (
          <Input
            label={`Item ${itemNumber} discount value`}
            inputMode="decimal"
            hint={
              discountType === 'percentage'
                ? 'Enter a percentage from 0 to 100.'
                : 'Enter a fixed amount in the invoice currency.'
            }
            error={itemErrors?.discountValue?.message}
            {...register(`lineItems.${index}.discountValue`)}
          />
        ) : null}
      </div>
    </div>
  )
}

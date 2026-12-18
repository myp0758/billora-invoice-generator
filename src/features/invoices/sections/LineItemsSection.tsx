import { useFieldArray, useFormContext } from 'react-hook-form'
import { Button, Card } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { createEmptyLineItem } from '../form/defaultInvoiceForm'
import { LineItemEditor } from '../LineItemEditor'

export function LineItemsSection() {
  const {
    control,
    formState: { errors },
  } = useFormContext<InvoiceFormValues>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lineItems',
    keyName: 'fieldKey',
  })
  const listError = errors.lineItems?.root?.message ?? errors.lineItems?.message

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">Line items</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Add the products or services on this invoice. Totals update from the calculation engine.
          </p>
        </div>
        <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={() => append(createEmptyLineItem())}>
          Add item
        </Button>
      </div>
      {listError ? <p className="mt-3 text-sm text-danger">{listError}</p> : null}
      <div className="mt-5 grid gap-4">
        {fields.map((field, index) => (
          <LineItemEditor
            key={field.fieldKey}
            index={index}
            canRemove={fields.length > 1}
            onRemove={() => remove(index)}
          />
        ))}
      </div>
    </Card>
  )
}

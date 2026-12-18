import { useFormContext, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { TEMPLATE_IDS, TEMPLATES } from '@/types'

export function TemplateSelector() {
  const { control, setValue } = useFormContext<InvoiceFormValues>()
  const templateId = useWatch({ control, name: 'templateId' })

  function selectTemplate(nextId: InvoiceFormValues['templateId']) {
    setValue('templateId', nextId, { shouldDirty: true })
  }

  return (
    <div className="grid gap-2">
      <p id="invoice-template-label" className="text-sm font-medium text-ink">
        Template
      </p>
      <div
        role="radiogroup"
        aria-labelledby="invoice-template-label"
        className="flex flex-col gap-2 sm:flex-row"
        onKeyDown={(event) => {
          const currentIndex = TEMPLATE_IDS.indexOf(templateId)
          if (currentIndex < 0) {
            return
          }

          const nextOffset = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
          if (nextOffset === 0) {
            return
          }

          event.preventDefault()
          const nextIndex = (currentIndex + nextOffset + TEMPLATE_IDS.length) % TEMPLATE_IDS.length
          const next = TEMPLATE_IDS[nextIndex]
          if (!next) {
            return
          }
          selectTemplate(next)
          const options = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')]
          options[nextIndex]?.focus()
        }}
      >
        {TEMPLATE_IDS.map((id) => (
          <Button
            key={id}
            type="button"
            role="radio"
            variant={templateId === id ? 'primary' : 'secondary'}
            size="sm"
            className="w-full sm:w-auto"
            aria-checked={templateId === id}
            tabIndex={templateId === id ? 0 : -1}
            onClick={() => selectTemplate(id)}
          >
            {TEMPLATES[id].name}
          </Button>
        ))}
      </div>
    </div>
  )
}

import { useId, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { readLogoDataUrl } from './form/logoFile'

export function LogoUploadField() {
  const inputId = useId()
  const { control, setValue } = useFormContext<InvoiceFormValues>()
  const logoDataUrl = useWatch({ control, name: 'logoDataUrl' })
  const [error, setError] = useState<string | null>(null)

  async function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0]

    if (!file) {
      return
    }

    const result = await readLogoDataUrl(file)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setError(null)
    setValue('logoDataUrl', result.dataUrl, { shouldDirty: true })
  }

  return (
    <div className="grid gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        Business logo
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="block w-full text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-sm file:font-medium file:text-accent"
        onChange={(event) => {
          void onFileChange(event.target.files)
          event.target.value = ''
        }}
      />
      <p className="text-sm text-ink-muted">Optional. PNG, JPEG, WebP, or GIF up to 512 KB.</p>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {logoDataUrl ? (
        <div className="flex items-center gap-3">
          <img src={logoDataUrl} alt="Selected business logo" className="h-12 w-12 rounded-md border border-line object-contain" />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setError(null)
              setValue('logoDataUrl', null, { shouldDirty: true })
            }}
          >
            Remove logo
          </Button>
        </div>
      ) : null}
    </div>
  )
}

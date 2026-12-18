import { useFormContext } from 'react-hook-form'
import { Card, Input, Textarea } from '@/components/ui'
import type { InvoiceFormValues } from '@/schemas/invoiceForm'
import { LogoUploadField } from '../LogoUploadField'

export function BusinessSection() {
  const {
    register,
    formState: { errors },
  } = useFormContext<InvoiceFormValues>()

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">Business information</h2>
      <p className="mt-1 text-sm text-ink-muted">These details appear as the sender on the invoice.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input
          label="Business name"
          autoComplete="organization"
          error={errors.businessName?.message}
          {...register('businessName')}
        />
        <Input
          label="Business email"
          type="email"
          autoComplete="email"
          error={errors.businessEmail?.message}
          {...register('businessEmail')}
        />
        <Input
          label="Phone number"
          type="tel"
          autoComplete="tel"
          hint="Optional"
          error={errors.businessPhone?.message}
          {...register('businessPhone')}
        />
        <Input
          label="Tax identification number"
          hint="Optional"
          error={errors.taxId?.message}
          {...register('taxId')}
        />
        <div className="sm:col-span-2">
          <Textarea
            label="Business address"
            hint="Optional"
            rows={3}
            error={errors.businessAddress?.message}
            {...register('businessAddress')}
          />
        </div>
        <div className="sm:col-span-2">
          <LogoUploadField />
        </div>
        <div className="sm:col-span-2">
          <Input
            label="Website"
            type="text"
            autoComplete="url"
            hint="Optional. Include a domain such as studio.example."
            error={errors.website?.message}
            {...register('website')}
          />
        </div>
      </div>
    </Card>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui'
import { invoiceFormSchema, type InvoiceFormValues } from '@/schemas/invoiceForm'
import { createInvoice, invoiceStoreMessage, updateInvoice } from '@/services/db'
import type { Invoice } from '@/types'
import { calculateFormTotals } from './form/calculateForm'
import { createDefaultInvoiceForm } from './form/defaultInvoiceForm'
import { invoiceToFormValues } from './form/invoiceToForm'
import { toInvoiceDraft } from './form/toInvoiceDraft'
import { InvoicePreviewAside, InvoiceTotalsLive } from './InvoiceLivePane'
import { BusinessSection } from './sections/BusinessSection'
import { ClientSection } from './sections/ClientSection'
import { InvoiceDetailsSection } from './sections/InvoiceDetailsSection'
import { LineItemsSection } from './sections/LineItemsSection'
import { PaymentSection } from './sections/PaymentSection'

type InvoiceBuilderProps = {
  existing?: Invoice
}

export function InvoiceBuilder({ existing }: InvoiceBuilderProps) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [identity] = useState(() => ({
    id: existing?.id ?? crypto.randomUUID(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    status: existing?.status ?? 'draft',
  }))
  const [defaultValues] = useState(() => (existing ? invoiceToFormValues(existing) : createDefaultInvoiceForm()))
  const [saved, setSaved] = useState<Invoice | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const form = useForm<InvoiceFormValues>({
    defaultValues,
    resolver: zodResolver(invoiceFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const {
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = form
  const hasErrors = Object.keys(errors).length > 0
  const isEditing = existing !== undefined

  async function onSave(formValues: InvoiceFormValues) {
    if (saving) {
      return
    }

    const calculationState = calculateFormTotals(formValues)

    if (calculationState.status !== 'ready') {
      setSaveError(calculationState.message)
      return
    }

    setSaving(true)
    setSaveError(null)

    try {
      const nextInvoice = toInvoiceDraft(formValues, {
        id: identity.id,
        createdAt: identity.createdAt,
        now: new Date().toISOString(),
        status: identity.status,
      })
      const persisted = isEditing ? await updateInvoice(nextInvoice) : await createInvoice(nextInvoice)
      setSaved(persisted)
    } catch (error) {
      setSaved(null)
      setSaveError(
        invoiceStoreMessage(
          error,
          isEditing
            ? 'The invoice could not be updated. Your edits are still on this page.'
            : 'The invoice could not be saved. Your entries are still on this page.',
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  function onCancel() {
    if (isDirty) {
      const leave = window.confirm('Leave this invoice? Unsaved changes will be discarded.')
      if (!leave) {
        return
      }
    }

    void navigate(isEditing && existing ? `/invoices/${existing.id}` : '/')
  }

  return (
    <FormProvider {...form}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)] xl:items-start">
        <form className="grid gap-4" noValidate onSubmit={handleSubmit(onSave)}>
          {hasErrors ? (
            <p role="alert" className="rounded-md border border-danger/20 bg-surface px-4 py-3 text-sm text-danger">
              Check the highlighted fields and try again.
            </p>
          ) : null}
          {saveError ? (
            <p role="alert" className="rounded-md border border-danger/20 bg-surface px-4 py-3 text-sm text-danger">
              {saveError}
            </p>
          ) : null}
          {saved ? (
            <p role="status" className="rounded-md border border-line bg-accent-soft px-4 py-3 text-sm text-ink">
              {isEditing ? 'Invoice' : 'Draft'} {saved.number} was saved in this browser.{' '}
              <Link to={`/invoices/${saved.id}`} className="font-medium text-accent">
                View invoice
              </Link>
              {' · '}
              <Link to="/dashboard" className="font-medium text-accent">
                Open dashboard
              </Link>
            </p>
          ) : null}
          <BusinessSection />
          <ClientSection />
          <InvoiceDetailsSection />
          <LineItemsSection />
          <PaymentSection />
          <InvoiceTotalsLive />
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting || saving}>
              {isEditing ? 'Save changes' : 'Save draft'}
            </Button>
            <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
        <InvoicePreviewAside />
      </div>
    </FormProvider>
  )
}

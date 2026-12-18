import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createInvoice } from '@/services/db'
import { createTestInvoice } from './invoiceFixture'
import { renderRoutes } from './renderRoutes'

describe('invoice management', () => {
  it('shows an empty dashboard', async () => {
    renderRoutes('/dashboard')
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(await screen.findByText('No invoices yet')).toBeInTheDocument()
  })

  it('explains when an invoice id cannot be found', async () => {
    renderRoutes('/invoices/missing-invoice')
    expect(await screen.findByRole('heading', { name: 'Invoice not found' })).toBeInTheDocument()
  })

  it('lists a saved invoice, opens it, and keeps stored values when editing', async () => {
    const user = userEvent.setup({ delay: null })
    const invoice = createTestInvoice({
      lineItems: [
        {
          id: 'line-1',
          description: 'Brand workshop',
          quantityMilli: 2000,
          unitPriceMinor: 25000,
          taxBasisPoints: 1000,
          discount: { type: 'percentage', basisPoints: 1000 },
        },
      ],
      discount: { type: 'fixed', amountMinor: 4500 },
    })
    await createInvoice(invoice)

    renderRoutes('/dashboard')
    expect((await screen.findAllByRole('link', { name: 'INV-001' })).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Marlow Supply').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/\$445\.50/).length).toBeGreaterThan(0)

    const invoiceLink = screen.getAllByRole('link', { name: 'INV-001' })[0]
    if (!invoiceLink) {
      throw new Error('Expected a saved invoice link.')
    }
    await user.click(invoiceLink)
    expect(await screen.findByRole('heading', { name: 'INV-001' })).toBeInTheDocument()
    expect(screen.getAllByText(/\$445\.50/).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('link', { name: 'Edit invoice' }))
    expect(await screen.findByRole('heading', { name: 'Edit invoice' })).toBeInTheDocument()
    expect(screen.getByLabelText('Item 1 quantity')).toHaveValue('2')
    expect(screen.getByLabelText('Item 1 unit price')).toHaveValue('250')
    expect(screen.getByLabelText('Invoice discount value')).toHaveValue('45')
  })

  it('keeps an invoice when the delete dialog is dismissed with Escape', async () => {
    const user = userEvent.setup({ delay: null })
    await createInvoice(createTestInvoice())
    renderRoutes('/dashboard')
    const deleteButtons = await screen.findAllByRole('button', { name: 'Delete' })
    const deleteButton = deleteButtons[0]
    if (!deleteButton) {
      throw new Error('Expected a delete button.')
    }
    await user.click(deleteButton)
    expect(await screen.findByRole('dialog', { name: 'Delete INV-001?' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Delete INV-001?' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'INV-001' }).length).toBeGreaterThan(0)
  })

  it('asks before importing a backup and can add a missing invoice', async () => {
    const user = userEvent.setup({ delay: null })
    await createInvoice(createTestInvoice())
    renderRoutes('/dashboard')
    expect(await screen.findByRole('heading', { name: 'Backup and restore' })).toBeInTheDocument()

    const incoming = createTestInvoice({
      id: '22222222-2222-4222-8222-222222222222',
      number: 'INV-002',
    })
    const file = new File(
      [JSON.stringify({
        format: 'billora-backup',
        version: 1,
        exportedAt: '2026-12-18T00:00:00.000Z',
        invoices: [createTestInvoice(), incoming],
      })],
      'billora-backup-2026-12-18.json',
      { type: 'application/json' },
    )
    await user.upload(screen.getByLabelText('Backup file'), file)
    expect(await screen.findByRole('dialog', { name: 'Review backup before importing' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Import new invoices' }))
    expect(await screen.findByText(/Imported 1 invoice/)).toBeInTheDocument()
    expect((await screen.findAllByRole('link', { name: 'INV-002' })).length).toBeGreaterThan(0)
  })
})

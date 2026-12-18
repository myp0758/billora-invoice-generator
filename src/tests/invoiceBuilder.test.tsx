import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoutes } from './renderRoutes'

function setupUser() {
  return userEvent.setup({ delay: null })
}

function setField(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function fillRequiredFields() {
  setField('Business name', 'Northwind Studio')
  setField('Business email', 'hello@northwind.test')
  setField('Client name', 'Marlow Supply')
  setField('Client email', 'ap@marlow.test')
  setField('Item 1 description', 'Brand workshop')
  setField('Item 1 unit price', '250')
}

async function renderBuilder() {
  renderRoutes('/create')
  await screen.findByLabelText('Business name')
}

describe('Invoice builder', () => {
  it('shows required business and client errors on submit', async () => {
    const user = setupUser()
    await renderBuilder()

    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    expect(await screen.findByText('Enter a business name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a business email.')).toBeInTheDocument()
    expect(screen.getByText('Enter a client name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a client email.')).toBeInTheDocument()
  })

  it('rejects invalid email addresses', async () => {
    const user = setupUser()
    await renderBuilder()

    setField('Business name', 'Northwind Studio')
    setField('Business email', 'not-an-email')
    setField('Client name', 'Marlow Supply')
    setField('Client email', 'also-bad')
    setField('Item 1 description', 'Brand workshop')
    setField('Item 1 unit price', '250')
    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    expect(await screen.findByText('Enter a valid business email.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid client email.')).toBeInTheDocument()
  })

  it('rejects a due date before the issue date', async () => {
    const user = setupUser()
    await renderBuilder()
    fillRequiredFields()

    setField('Issue date', '2026-12-20')
    setField('Due date', '2026-12-10')
    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    expect(await screen.findByText('Due date cannot be before the issue date.')).toBeInTheDocument()
  })

  it('rejects negative quantity, negative price, invalid tax, and invalid discount', async () => {
    const user = setupUser()
    await renderBuilder()
    fillRequiredFields()

    setField('Item 1 quantity', '-1')
    setField('Item 1 unit price', '-10')
    setField('Item 1 tax percentage', '120')
    fireEvent.change(screen.getByLabelText('Item 1 discount type'), { target: { value: 'percentage' } })
    setField('Item 1 discount value', '150')
    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    expect(await screen.findByText('Quantity cannot be negative.')).toBeInTheDocument()
    expect(screen.getByText('Unit price cannot be negative.')).toBeInTheDocument()
    expect(screen.getByText('Tax must be between 0 and 100.')).toBeInTheDocument()
    expect(screen.getByText('Discount must be between 0 and 100.')).toBeInTheDocument()
  })

  it('adds, edits, and removes line items', async () => {
    const user = setupUser()
    await renderBuilder()

    expect(screen.getByLabelText('Item 1 description')).toBeInTheDocument()
    expect(screen.queryByLabelText('Item 2 description')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove item 1' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByLabelText('Item 2 description')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Item 2 description'), 'Follow-up session')
    expect(screen.getByLabelText('Item 2 description')).toHaveValue('Follow-up session')

    await user.click(screen.getByRole('button', { name: 'Remove item 2' }))
    expect(screen.queryByLabelText('Item 2 description')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Item 1 description')).toBeInTheDocument()
  })

  it('updates form values and selects a currency', async () => {
    const user = setupUser()
    await renderBuilder()

    await user.type(screen.getByLabelText('Business name'), 'Northwind Studio')
    expect(screen.getByLabelText('Business name')).toHaveValue('Northwind Studio')

    expect(screen.getByLabelText('Currency')).toHaveValue('USD')
    await user.selectOptions(screen.getByLabelText('Currency'), 'PKR')
    expect(screen.getByLabelText('Currency')).toHaveValue('PKR')
  })

  it('clears a field error after the value is corrected', async () => {
    const user = setupUser()
    await renderBuilder()

    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(await screen.findByText('Enter a business name.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Business name'), 'Northwind Studio')
    expect(screen.queryByText('Enter a business name.')).not.toBeInTheDocument()
  })

  it('saves a valid draft in the browser database', async () => {
    const user = setupUser()
    await renderBuilder()
    fillRequiredFields()
    fireEvent.change(screen.getByLabelText('Currency'), { target: { value: 'EUR' } })
    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    expect(await screen.findByText(/Draft INV-001 was saved in this browser/)).toBeInTheDocument()
    expect(screen.getByLabelText('Business name')).toHaveValue('Northwind Studio')
    expect(screen.getByLabelText('Currency')).toHaveValue('EUR')
  })

  it('updates live totals when quantity, price, tax, or discounts change', async () => {
    await renderBuilder()
    fillRequiredFields()

    expect(await screen.findByText('Grand total')).toBeInTheDocument()
    expect(screen.getAllByText('$250.00').length).toBeGreaterThan(0)

    setField('Item 1 quantity', '2')
    expect(screen.getAllByText('$500.00').length).toBeGreaterThan(0)

    setField('Item 1 tax percentage', '10')
    expect(screen.getAllByText('$550.00').length).toBeGreaterThan(0)

    fireEvent.change(screen.getByLabelText('Item 1 discount type'), { target: { value: 'percentage' } })
    setField('Item 1 discount value', '10')
    expect(screen.getAllByText('$495.00').length).toBeGreaterThan(0)

    fireEvent.change(screen.getByLabelText('Invoice discount type'), { target: { value: 'fixed' } })
    setField('Invoice discount value', '45')
    expect(screen.getAllByText('$445.50').length).toBeGreaterThan(0)
  })

  it('keeps the same totals when the template changes', async () => {
    const user = setupUser()
    await renderBuilder()
    fillRequiredFields()
    setField('Item 1 tax percentage', '10')

    expect(screen.getAllByText('$275.00').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('radio', { name: 'Minimal' }))
    expect(screen.getByRole('radio', { name: 'Minimal' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByText('$275.00').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('radio', { name: 'Modern' }))
    expect(screen.getByRole('radio', { name: 'Modern' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByText('$275.00').length).toBeGreaterThan(0)
    expect(screen.getByLabelText('Item 1 unit price')).toHaveValue('250')
  })

  it('rejects an oversized or unsupported logo and can remove a valid logo', async () => {
    const user = setupUser()
    await renderBuilder()

    const input = screen.getByLabelText('Business logo')
    const oversized = new File([new Uint8Array(512 * 1024 + 1)], 'logo.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [oversized] } })
    expect(await screen.findByText('Logo must be 512 KB or smaller.')).toBeInTheDocument()

    const unsupported = new File(['not-an-image'], 'notes.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [unsupported] } })
    expect(await screen.findByText('Choose a PNG, JPEG, WebP, or GIF image.')).toBeInTheDocument()

    const logo = new File(['logo-bytes'], 'logo.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [logo] } })
    expect(await screen.findByAltText('Selected business logo')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove logo' }))
    expect(screen.queryByAltText('Selected business logo')).not.toBeInTheDocument()
  })
})

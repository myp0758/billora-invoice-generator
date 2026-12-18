import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { Badge, Button, IconButton, Input, Textarea } from '@/components/ui'

describe('design system controls', () => {
  it('connects labels, hints, and errors on fields', () => {
    render(
      <>
        <Input label="Business email" hint="We show this on the invoice." error="Enter a valid email." />
        <Textarea label="Notes" error="Notes are too long." />
        <Badge>Sample</Badge>
      </>,
    )

    const email = screen.getByRole('textbox', { name: 'Business email' })
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('We show this on the invoice. Enter a valid email.')
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Sample')).toBeInTheDocument()
  })

  it('renders a link button and an icon button', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <MemoryRouter>
        <Button to="/create">Create Free Invoice</Button>
        <IconButton label="Open menu" onClick={onClick}>
          Menu
        </IconButton>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Create Free Invoice' })).toHaveAttribute('href', '/create')
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
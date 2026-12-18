import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoutes } from './renderRoutes'

describe('Landing page', () => {
  it('links the primary actions and shows the three templates', async () => {
    const user = userEvent.setup({ delay: null })
    renderRoutes()

    expect(screen.getByRole('link', { name: 'Explore Templates' })).toHaveAttribute('href', '/#templates')
    expect(screen.getByRole('heading', { name: 'Minimal' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Professional' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Modern' })).toBeInTheDocument()
    expect(screen.getAllByText('Fieldnote Studio').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('link', { name: 'Create Free Invoice' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Invoice editor' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Business name' })).toBeInTheDocument()
    expect(screen.getByText(/stores this invoice in this browser only/i)).toBeInTheDocument()
  })

  it('opens a question and the mobile menu from the keyboard', async () => {
    const user = userEvent.setup()
    renderRoutes()

    const currency = screen.getByRole('button', { name: 'Can I use different currencies?' })
    expect(currency).toHaveAttribute('aria-expanded', 'false')
    await user.click(currency)
    expect(currency).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/does not convert between currencies/i)).toBeInTheDocument()

    const menu = screen.getByRole('button', { name: 'Open menu' })
    await user.click(menu)
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false')
  })
})

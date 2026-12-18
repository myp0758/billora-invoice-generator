import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoutes } from './renderRoutes'

describe('App', () => {
  it('renders the product name, tagline, and landing headline', () => {
    renderRoutes()

    expect(screen.getAllByRole('link', { name: 'Billora' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Professional Invoices. Made Simple.').length).toBeGreaterThan(0)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Create Professional Invoices in Minutes.' }),
    ).toBeInTheDocument()
  })
})

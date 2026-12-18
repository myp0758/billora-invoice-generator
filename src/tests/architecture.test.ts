import { describe, expect, it } from 'vitest'
import { BASIS_POINT_SCALE, MINOR_UNIT_FACTOR, QUANTITY_SCALE } from '@/lib/money'
import { DB_NAME, DB_VERSION } from '@/services/db'
import { CURRENCIES, CURRENCY_CODES, TEMPLATE_IDS } from '@/types'

describe('architecture contracts', () => {
  it('lists the supported currencies and gives each two decimal places', () => {
    expect([...CURRENCY_CODES]).toEqual([
      'USD',
      'EUR',
      'GBP',
      'PKR',
      'AED',
      'SAR',
      'CAD',
      'AUD',
    ])

    for (const code of CURRENCY_CODES) {
      expect(CURRENCIES[code].minorUnitExponent).toBe(2)
    }
  })

  it('defines the three invoice templates', () => {
    expect([...TEMPLATE_IDS]).toEqual(['minimal', 'professional', 'modern'])
  })

  it('stores money, quantity, and percentages as integers', () => {
    expect(MINOR_UNIT_FACTOR).toBe(100)
    expect(QUANTITY_SCALE).toBe(1000)
    expect(BASIS_POINT_SCALE).toBe(10_000)
  })

  it('reserves a versioned local database name', () => {
    expect(DB_NAME).toBe('billora')
    expect(DB_VERSION).toBe(1)
  })
})

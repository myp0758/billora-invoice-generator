export const CURRENCY_CODES = [
  'USD',
  'EUR',
  'GBP',
  'PKR',
  'AED',
  'SAR',
  'CAD',
  'AUD',
] as const

export type CurrencyCode = (typeof CURRENCY_CODES)[number]

export type CurrencyDefinition = {
  code: CurrencyCode
  name: string
  /**
   * ISO 4217 minor-unit exponent.
   * Every currency in the initial release uses 2, so one major unit is 100 minor units.
   */
  minorUnitExponent: 2
}

/**
 * Display metadata only. Billora does not convert between currencies.
 * An amount of 1000 minor units is 10.00 in whichever currency the invoice uses.
 */
export const CURRENCIES: Record<CurrencyCode, CurrencyDefinition> = {
  USD: { code: 'USD', name: 'US Dollar', minorUnitExponent: 2 },
  EUR: { code: 'EUR', name: 'Euro', minorUnitExponent: 2 },
  GBP: { code: 'GBP', name: 'British Pound', minorUnitExponent: 2 },
  PKR: { code: 'PKR', name: 'Pakistani Rupee', minorUnitExponent: 2 },
  AED: { code: 'AED', name: 'UAE Dirham', minorUnitExponent: 2 },
  SAR: { code: 'SAR', name: 'Saudi Riyal', minorUnitExponent: 2 },
  CAD: { code: 'CAD', name: 'Canadian Dollar', minorUnitExponent: 2 },
  AUD: { code: 'AUD', name: 'Australian Dollar', minorUnitExponent: 2 },
}

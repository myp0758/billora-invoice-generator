import type { CurrencyCode } from './currency.ts'
import type { TemplateId } from './template.ts'

/** Defaults for a new invoice. Stored locally and independent of any single invoice. */
export type UserPreferences = {
  defaultTemplateId: TemplateId
  defaultCurrency: CurrencyCode
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultTemplateId: 'professional',
  defaultCurrency: 'USD',
}

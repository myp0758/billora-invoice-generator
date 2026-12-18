import type { DBSchema } from 'idb'
import type { BusinessSnapshot, Invoice, UserPreferences } from '@/types'
import {
  INDEX_INVOICES_BY_STATUS,
  INDEX_INVOICES_BY_UPDATED,
  STORE_BUSINESS_PROFILE,
  STORE_INVOICES,
  STORE_PREFERENCES,
} from './constants.ts'

export interface BilloraSchema extends DBSchema {
  [STORE_INVOICES]: {
    key: string
    value: Invoice
    indexes: {
      [INDEX_INVOICES_BY_UPDATED]: string
      [INDEX_INVOICES_BY_STATUS]: Invoice['status']
    }
  }
  [STORE_BUSINESS_PROFILE]: {
    key: string
    value: BusinessSnapshot
  }
  [STORE_PREFERENCES]: {
    key: string
    value: UserPreferences
  }
}

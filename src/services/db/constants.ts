/** One IndexedDB database for this origin. Data never leaves the browser. */
export const DB_NAME = 'billora'

/**
 * Increment when object stores or indexes change.
 * Opening the database runs every upgrade after the stored version.
 */
export const DB_VERSION = 1

export const STORE_INVOICES = 'invoices'
export const STORE_BUSINESS_PROFILE = 'businessProfile'
export const STORE_PREFERENCES = 'preferences'

export const INDEX_INVOICES_BY_UPDATED = 'by-updatedAt'
export const INDEX_INVOICES_BY_STATUS = 'by-status'

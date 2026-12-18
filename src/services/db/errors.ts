export type InvoiceStoreErrorCode =
  | 'unavailable'
  | 'quota'
  | 'read'
  | 'write'
  | 'not-found'
  | 'corrupt'
  | 'conflict'

export class InvoiceStoreError extends Error {
  readonly code: InvoiceStoreErrorCode

  constructor(code: InvoiceStoreErrorCode, message: string) {
    super(message)
    this.name = 'InvoiceStoreError'
    this.code = code
  }
}

function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error && typeof error.name === 'string') {
    return error.name
  }

  return ''
}

export function toInvoiceStoreError(
  error: unknown,
  fallbackCode: InvoiceStoreErrorCode,
  fallbackMessage: string,
): InvoiceStoreError {
  if (error instanceof InvoiceStoreError) {
    return error
  }

  const name = errorName(error)

  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return new InvoiceStoreError(
      'quota',
      'This browser is out of storage space. Nothing was saved. Free some space and try again.',
    )
  }

  if (name === 'InvalidStateError' || name === 'UnknownError' || name === 'AbortError') {
    return new InvoiceStoreError(
      'unavailable',
      'Billora could not open the browser database. The invoice was not saved.',
    )
  }

  return new InvoiceStoreError(fallbackCode, fallbackMessage)
}

export function invoiceStoreMessage(error: unknown, fallback: string): string {
  if (error instanceof InvoiceStoreError) {
    return error.message
  }

  return fallback
}

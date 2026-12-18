import { openDB, type IDBPDatabase } from 'idb'
import {
  DB_NAME,
  DB_VERSION,
  INDEX_INVOICES_BY_STATUS,
  INDEX_INVOICES_BY_UPDATED,
  STORE_INVOICES,
} from './constants.ts'
import { InvoiceStoreError, toInvoiceStoreError } from './errors.ts'
import type { BilloraSchema } from './schema.ts'
import { applyUpgrades, type UpgradeTarget } from './upgrade.ts'

let databasePromise: Promise<IDBPDatabase<BilloraSchema>> | null = null

function indexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined'
}

function upgradeAdapter(db: IDBPDatabase<BilloraSchema>): UpgradeTarget {
  return {
    objectStoreNames: {
      contains(name) {
        return db.objectStoreNames.contains(name)
      },
    },
    createObjectStore(name, options) {
      if (name === STORE_INVOICES) {
        const store = db.createObjectStore(STORE_INVOICES, options)
        return {
          createIndex(indexName, keyPath) {
            if (indexName === INDEX_INVOICES_BY_UPDATED || indexName === INDEX_INVOICES_BY_STATUS) {
              store.createIndex(indexName, keyPath)
            }
          },
        }
      }

      db.createObjectStore(name, options)
      return {
        createIndex() {
          return undefined
        },
      }
    },
  }
}

async function openDatabase(): Promise<IDBPDatabase<BilloraSchema>> {
  if (!indexedDbAvailable()) {
    throw new InvoiceStoreError(
      'unavailable',
      'This browser does not provide IndexedDB, so invoices cannot be saved here.',
    )
  }

  try {
    return await openDB<BilloraSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        applyUpgrades(upgradeAdapter(db), oldVersion, DB_VERSION)
      },
    })
  } catch (error) {
    throw toInvoiceStoreError(
      error,
      'unavailable',
      'Billora could not open the browser database. Saved invoices cannot be read until that succeeds.',
    )
  }
}

export function openBilloraDb(): Promise<IDBPDatabase<BilloraSchema>> {
  if (!databasePromise) {
    databasePromise = openDatabase().catch((error: unknown) => {
      databasePromise = null
      throw error
    })
  }

  return databasePromise
}

export async function closeBilloraDb(): Promise<void> {
  if (!databasePromise) {
    return
  }

  try {
    const db = await databasePromise
    db.close()
  } catch {
    // A failed open already cleared itself. Closing is best-effort.
  } finally {
    databasePromise = null
  }
}

import {
  DB_VERSION,
  INDEX_INVOICES_BY_STATUS,
  INDEX_INVOICES_BY_UPDATED,
  STORE_BUSINESS_PROFILE,
  STORE_INVOICES,
  STORE_PREFERENCES,
} from './constants.ts'

export type UpgradeStore = {
  createIndex: (name: string, keyPath: string) => unknown
}

type StoreName = typeof STORE_INVOICES | typeof STORE_BUSINESS_PROFILE | typeof STORE_PREFERENCES

export type UpgradeTarget = {
  objectStoreNames: { contains: (name: StoreName) => boolean }
  createObjectStore: (name: StoreName, options?: { keyPath?: string }) => UpgradeStore
}

type UpgradeStep = {
  version: number
  upgrade: (db: UpgradeTarget) => void
}

function createInvoiceStore(db: UpgradeTarget): void {
  if (db.objectStoreNames.contains(STORE_INVOICES)) {
    return
  }

  const store = db.createObjectStore(STORE_INVOICES, { keyPath: 'id' })
  store.createIndex(INDEX_INVOICES_BY_UPDATED, 'updatedAt')
  store.createIndex(INDEX_INVOICES_BY_STATUS, 'status')
}

function createNamedStore(db: UpgradeTarget, name: StoreName): void {
  if (!db.objectStoreNames.contains(name)) {
    db.createObjectStore(name)
  }
}

const UPGRADES: UpgradeStep[] = [
  {
    version: 1,
    upgrade(db) {
      createInvoiceStore(db)
      createNamedStore(db, STORE_BUSINESS_PROFILE)
      createNamedStore(db, STORE_PREFERENCES)
    },
  },
]

/**
 * Runs only the steps after `oldVersion`. Existing stores are left in place so
 * an upgrade cannot wipe invoices that were already saved.
 */
export function applyUpgrades(db: UpgradeTarget, oldVersion: number, newVersion = DB_VERSION): void {
  for (const step of UPGRADES) {
    if (oldVersion < step.version && step.version <= newVersion) {
      step.upgrade(db)
    }
  }
}

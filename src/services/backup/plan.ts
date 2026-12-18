import type { Invoice } from '@/types'

export type ImportMode = 'new-only' | 'replace-same-id'

export type ImportPlan = {
  fresh: Invoice[]
  sameId: Invoice[]
  numberConflicts: Invoice[]
}

export type ImportSelection = {
  writes: Invoice[]
  replacedIds: string[]
  skipped: number
}

function byId(invoices: readonly Invoice[]): Map<string, Invoice> {
  return new Map(invoices.map((invoice) => [invoice.id, invoice]))
}

function numberOwners(invoices: readonly Invoice[]): Map<string, string> {
  return new Map(invoices.map((invoice) => [invoice.number, invoice.id]))
}

export function planImport(existing: readonly Invoice[], incoming: readonly Invoice[]): ImportPlan {
  const existingIds = new Set(existing.map((invoice) => invoice.id))
  const owners = numberOwners(existing)
  const fresh: Invoice[] = []
  const sameId: Invoice[] = []
  const numberConflicts: Invoice[] = []

  for (const invoice of incoming) {
    if (existingIds.has(invoice.id)) {
      sameId.push(invoice)
      continue
    }

    const owner = owners.get(invoice.number)
    if (owner && owner !== invoice.id) {
      numberConflicts.push(invoice)
      continue
    }

    fresh.push(invoice)
  }

  return { fresh, sameId, numberConflicts }
}

/**
 * `new-only` writes invoices whose id and number are both unused.
 * `replace-same-id` also replaces records with the same id when the incoming
 * number does not collide with a different invoice that is being kept.
 * Invoice-number collisions with a different id are never overwritten.
 */
export function selectImport(existing: readonly Invoice[], incoming: readonly Invoice[], mode: ImportMode): ImportSelection {
  const plan = planImport(existing, incoming)
  const existingById = byId(existing)
  const taken = numberOwners(existing)
  const writes: Invoice[] = []
  const replacedIds: string[] = []

  if (mode === 'replace-same-id') {
    for (const invoice of plan.sameId) {
      const holder = taken.get(invoice.number)
      if (holder && holder !== invoice.id) {
        continue
      }

      const previous = existingById.get(invoice.id)
      if (previous && previous.number !== invoice.number && taken.get(previous.number) === invoice.id) {
        taken.delete(previous.number)
      }

      taken.set(invoice.number, invoice.id)
      writes.push(invoice)
      replacedIds.push(invoice.id)
    }
  }

  for (const invoice of plan.fresh) {
    const holder = taken.get(invoice.number)
    if (holder && holder !== invoice.id) {
      continue
    }

    taken.set(invoice.number, invoice.id)
    writes.push(invoice)
  }

  if (mode === 'replace-same-id') {
    for (const invoice of plan.numberConflicts) {
      const holder = taken.get(invoice.number)
      if (holder && holder !== invoice.id) {
        continue
      }

      taken.set(invoice.number, invoice.id)
      writes.push(invoice)
    }
  }

  return {
    writes,
    replacedIds,
    skipped: incoming.length - writes.length,
  }
}

export function sameWriteIds(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) {
    return false
  }

  const expected = [...right].sort()
  const actual = [...left].sort()
  return actual.every((id, index) => id === expected[index])
}

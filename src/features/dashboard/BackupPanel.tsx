import { useId, useRef, useState } from 'react'
import { Button, Dialog } from '@/components/ui'
import {
  applyInvoiceImport,
  backupFilename,
  createBackup,
  downloadTextFile,
  planImport,
  readBackup,
  selectImport,
  serializeBackup,
  type BilloraBackup,
  type ImportMode,
  type ImportPlan,
} from '@/services/backup'
import { invoiceStoreMessage, listInvoices } from '@/services/db'
import type { Invoice } from '@/types'

type BackupPanelProps = {
  disabled?: boolean
  onImported: () => void
}

const MAX_BACKUP_BYTES = 12 * 1024 * 1024

function importSummary(result: { imported: number; replaced: number; skipped: number }): string {
  const imported = result.imported === 1 ? 'Imported 1 invoice.' : `Imported ${result.imported} invoices.`
  const replaced = result.replaced === 0 ? '' : result.replaced === 1 ? ' Replaced 1 invoice with the same id.' : ` Replaced ${result.replaced} invoices with the same id.`
  const skipped = result.skipped === 0 ? '' : result.skipped === 1 ? ' Left 1 conflicting invoice unchanged.' : ` Left ${result.skipped} conflicting invoices unchanged.`
  return `${imported}${replaced}${skipped}`
}

export function BackupPanel({ disabled = false, onImported }: BackupPanelProps) {
  const inputId = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ backup: BilloraBackup; existing: Invoice[] } | null>(null)

  function clearFile() {
    if (fileRef.current) {
      fileRef.current.value = ''
    }
  }

  async function onExport() {
    setBusy(true)
    setError(null)
    setStatus(null)

    try {
      const stored = await listInvoices()
      const now = new Date()
      const created = createBackup(stored.invoices, now)

      if (!created.ok) {
        setError(created.message)
        return
      }

      const filename = backupFilename(now)
      downloadTextFile(serializeBackup(created.value), filename)
      const skipped =
        stored.corruptCount > 0
          ? ` ${stored.corruptCount} unreadable record${stored.corruptCount === 1 ? ' was' : 's were'} left out of the file.`
          : ''
      const count = created.value.invoices.length
      const noun = count === 1 ? 'invoice' : 'invoices'
      setStatus(`Exported ${count} ${noun} to ${filename}.${skipped}`)
    } catch (exportError) {
      setError(invoiceStoreMessage(exportError, 'The backup could not be exported. Your saved invoices were not changed.'))
    } finally {
      setBusy(false)
    }
  }

  async function onFile(file: File | undefined) {
    setError(null)
    setStatus(null)
    setPending(null)

    if (!file) {
      return
    }

    if (file.size > MAX_BACKUP_BYTES) {
      setError('This backup file is too large to import. Nothing was changed.')
      clearFile()
      return
    }

    try {
      const parsed = readBackup(await file.text())

      if (!parsed.ok) {
        setError(parsed.message)
        clearFile()
        return
      }

      const stored = await listInvoices()
      setPending({ backup: parsed.value, existing: stored.invoices })
    } catch (readError) {
      setError(invoiceStoreMessage(readError, 'The backup could not be read. Nothing was changed.'))
      clearFile()
    }
  }

  function closeImport() {
    if (busy) {
      return
    }

    setPending(null)
    clearFile()
  }

  async function confirmImport(mode: ImportMode) {
    if (!pending) {
      return
    }

    setBusy(true)
    setError(null)
    setStatus(null)

    try {
      const stored = await listInvoices()
      const selection = selectImport(stored.invoices, pending.backup.invoices, mode)
      const result = await applyInvoiceImport({
        invoices: pending.backup.invoices,
        mode,
        expectedWriteIds: selection.writes.map((invoice) => invoice.id),
      })
      setPending(null)
      clearFile()
      setStatus(importSummary(result))
      onImported()
    } catch (importError) {
      setStatus(null)
      setError(invoiceStoreMessage(importError, 'The backup could not be imported. No invoices were changed.'))
    } finally {
      setBusy(false)
    }
  }

  const review = pending ? planImport(pending.existing, pending.backup.invoices) : null

  return (
    <div className="mt-6 rounded-lg border border-line bg-surface p-4">
      <h2 className="text-base font-semibold text-ink">Backup and restore</h2>
      <p className="mt-2 text-sm leading-6 text-ink-muted">
        Invoices stay in this browser and are not synced to a cloud account. Clearing this site’s
        data removes them. Download a JSON backup periodically. A backup contains business and
        client details, so store that file somewhere private. Browser storage is not encrypted.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="secondary" disabled={disabled || busy} onClick={() => void onExport()}>
          Export backup
        </Button>
        <Button type="button" variant="secondary" disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
          Import backup
        </Button>
        <input
          ref={fileRef}
          id={inputId}
          className="sr-only"
          type="file"
          accept="application/json,.json"
          tabIndex={-1}
          aria-label="Backup file"
          onChange={(event) => {
            const file = event.target.files?.[0]
            void onFile(file)
          }}
        />
      </div>
      {status ? (
        <p role="status" className="mt-3 text-sm text-ink">
          {status}
        </p>
      ) : null}
      {error && pending === null ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Dialog open={pending !== null} title="Review backup before importing" onClose={closeImport} busy={busy}>
        {pending && review ? (
          <ImportSummary
            backup={pending.backup}
            plan={review}
            busy={busy}
            onClose={closeImport}
            error={error}
            onConfirm={(mode) => void confirmImport(mode)}
          />
        ) : null}
      </Dialog>
    </div>
  )
}

function ImportSummary({
  backup,
  plan,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  backup: BilloraBackup
  plan: ImportPlan
  busy: boolean
  error: string | null
  onClose: () => void
  onConfirm: (mode: ImportMode) => void
}) {
  const freshCount = plan.fresh.length
  const sameIdCount = plan.sameId.length
  const numberCount = plan.numberConflicts.length
  const canImportNew = freshCount > 0
  const canReplace = sameIdCount > 0 || freshCount > 0

  return (
    <div className="grid gap-3">
      <p className="text-sm leading-6 text-ink">
        This backup contains {backup.invoices.length} {backup.invoices.length === 1 ? 'invoice' : 'invoices'}, exported{' '}
        {backup.exportedAt}. Nothing is written until you choose an action.
      </p>
      <ul className="grid gap-1 text-sm text-ink-muted">
        <li>{freshCount} can be added without changing saved invoices.</li>
        <li>{sameIdCount} match an invoice id that is already saved.</li>
        <li>{numberCount} use an invoice number that belongs to a different saved invoice.</li>
      </ul>
      <p className="text-sm leading-6 text-ink-muted">
        Importing new invoices skips conflicts. Replacing same ids updates those records and still
        skips a different invoice that already uses the same number. Original ids and timestamps
        from the backup are kept.
      </p>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="secondary" disabled={busy || !canImportNew} onClick={() => onConfirm('new-only')}>
          Import new invoices
        </Button>
        <Button type="button" disabled={busy || !canReplace} onClick={() => onConfirm('replace-same-id')}>
          Replace matching ids
        </Button>
      </div>
    </div>
  )
}

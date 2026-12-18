import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import { closeBilloraDb, DB_NAME } from '@/services/db'
import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

configure({ asyncUtilTimeout: 5000 })

afterEach(async () => {
  cleanup()
  await closeBilloraDb()
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error ?? new Error('Could not reset the test database.'))
    request.onblocked = () => resolve()
  })
})

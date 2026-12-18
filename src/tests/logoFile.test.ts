import { describe, expect, it } from 'vitest'
import { MAX_LOGO_BYTES, validateLogoFile } from '@/features/invoices/form/logoFile'

describe('logo file validation', () => {
  it('accepts a supported image within 512 KB', () => {
    const file = new File(['logo'], 'logo.png', { type: 'image/png' })
    expect(validateLogoFile(file)).toBeNull()
  })

  it('rejects unsupported types and files over 512 KB before conversion', () => {
    const pdf = new File(['doc'], 'notes.pdf', { type: 'application/pdf' })
    const oversized = new File([new Uint8Array(MAX_LOGO_BYTES + 1)], 'logo.png', { type: 'image/png' })

    expect(validateLogoFile(pdf)).toBe('Choose a PNG, JPEG, WebP, or GIF image.')
    expect(validateLogoFile(oversized)).toBe('Logo must be 512 KB or smaller.')
  })
})

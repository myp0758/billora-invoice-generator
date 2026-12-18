export const MAX_LOGO_BYTES = 512 * 1024

export const LOGO_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const

export type LogoFileResult =
  | { ok: true; dataUrl: string }
  | { ok: false; message: string }

export function validateLogoFile(file: File): string | null {
  if (!LOGO_IMAGE_TYPES.some((type) => type === file.type)) {
    return 'Choose a PNG, JPEG, WebP, or GIF image.'
  }

  if (file.size > MAX_LOGO_BYTES) {
    return 'Logo must be 512 KB or smaller.'
  }

  return null
}

export function readLogoDataUrl(file: File): Promise<LogoFileResult> {
  const validationError = validateLogoFile(file)

  if (validationError) {
    return Promise.resolve({ ok: false, message: validationError })
  }

  return new Promise((resolve) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith('data:image/')) {
        resolve({ ok: false, message: 'The logo could not be read.' })
        return
      }

      resolve({ ok: true, dataUrl: reader.result })
    }

    reader.onerror = () => {
      resolve({ ok: false, message: 'The logo could not be read.' })
    }

    reader.readAsDataURL(file)
  })
}

import type { PreviewDensity } from './sampleInvoice'

export function previewTone(density: PreviewDensity) {
  if (density === 'compact') {
    return {
      pad: 'p-4',
      title: 'text-lg',
      body: 'text-[11px] leading-4',
      label: 'text-[10px] tracking-[0.14em] uppercase',
      total: 'text-base',
    }
  }

  return {
    pad: 'p-6 sm:p-8',
    title: 'text-3xl',
    body: 'text-sm leading-5',
    label: 'text-[11px] tracking-[0.16em] uppercase',
    total: 'text-2xl',
  }
}

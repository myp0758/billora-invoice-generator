export const TEMPLATE_IDS = ['minimal', 'professional', 'modern'] as const

export type TemplateId = (typeof TEMPLATE_IDS)[number]

export type TemplateDefinition = {
  id: TemplateId
  name: string
  description: string
}

/**
 * Template identity is data. Switching a template must not change invoice fields.
 * Marketing previews use these ids. The live invoice renderer uses the same ids.
 */
export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean, typography-focused invoice.',
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    description: 'Structured corporate invoice with clear sections.',
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    description: 'Contemporary layout with a distinctive hierarchy.',
  },
}

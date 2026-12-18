import { z } from 'zod'
import { isIsoDate } from '@/schemas/isoDate'
import { parseScaledDecimal, type ScaledDecimalFailure } from '@/schemas/parseScaledDecimal'
import {
  MAX_AMOUNT_MINOR,
  MAX_BASIS_POINTS,
  MAX_QUANTITY_MILLI,
} from '@/lib/money'
import { CURRENCY_CODES, TEMPLATE_IDS } from '@/types'

export const DISCOUNT_TYPES = ['none', 'percentage', 'fixed'] as const

export type DiscountType = (typeof DISCOUNT_TYPES)[number]

function requiredEmail(requiredMessage: string, invalidMessage: string) {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine((value) => z.email().safeParse(value).success, invalidMessage)
}

function optionalPhone(message: string) {
  return z
    .string()
    .trim()
    .max(40, 'Phone number is too long.')
    .refine((value) => value === '' || /^[+]?[\d\s().-]{6,40}$/.test(value), message)
}

function optionalWebsite(value: string): boolean {
  const trimmed = value.trim()

  if (trimmed === '') {
    return true
  }

  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const url = new URL(candidate)
    return url.hostname.includes('.')
  } catch {
    return false
  }
}

function scaledMessage(
  reason: ScaledDecimalFailure,
  messages: {
    empty: string
    negative: string
    invalid: string
    decimals: string
    tooLarge: string
  },
): string {
  switch (reason) {
    case 'empty':
      return messages.empty
    case 'negative':
      return messages.negative
    case 'invalid':
      return messages.invalid
    case 'decimals':
      return messages.decimals
    case 'too-large':
      return messages.tooLarge
  }
}

function addScaledIssue(
  ctx: z.RefinementCtx,
  path: Array<string | number>,
  raw: string,
  decimalPlaces: number,
  max: number,
  messages: {
    empty: string
    negative: string
    invalid: string
    decimals: string
    tooLarge: string
  },
) {
  const parsed = parseScaledDecimal(raw, decimalPlaces, max)

  if (!parsed.ok) {
    ctx.addIssue({
      code: 'custom',
      path,
      message: scaledMessage(parsed.reason, messages),
    })
  }
}

const lineItemSchema = z
  .object({
    id: z.string().min(1),
    description: z.string().trim().min(1, 'Enter a description.').max(200, 'Description is too long.'),
    quantity: z.string(),
    unitPrice: z.string(),
    taxPercent: z.string(),
    discountType: z.enum(DISCOUNT_TYPES),
    discountValue: z.string(),
  })
  .superRefine((item, ctx) => {
    addScaledIssue(ctx, ['quantity'], item.quantity, 3, MAX_QUANTITY_MILLI, {
      empty: 'Enter a quantity.',
      negative: 'Quantity cannot be negative.',
      invalid: 'Enter a valid quantity.',
      decimals: 'Use at most 3 decimal places.',
      tooLarge: 'Quantity is too large.',
    })

    addScaledIssue(ctx, ['unitPrice'], item.unitPrice, 2, MAX_AMOUNT_MINOR, {
      empty: 'Enter a unit price.',
      negative: 'Unit price cannot be negative.',
      invalid: 'Enter a valid unit price.',
      decimals: 'Use at most 2 decimal places.',
      tooLarge: 'Unit price is too large.',
    })

    addScaledIssue(ctx, ['taxPercent'], item.taxPercent, 2, MAX_BASIS_POINTS, {
      empty: 'Enter a tax percentage.',
      negative: 'Tax must be between 0 and 100.',
      invalid: 'Enter a valid tax percentage.',
      decimals: 'Use at most 2 decimal places.',
      tooLarge: 'Tax must be between 0 and 100.',
    })

    if (item.discountType === 'none') {
      return
    }

    if (item.discountType === 'percentage') {
      addScaledIssue(ctx, ['discountValue'], item.discountValue, 2, MAX_BASIS_POINTS, {
        empty: 'Enter a discount.',
        negative: 'Discount must be between 0 and 100.',
        invalid: 'Enter a valid discount.',
        decimals: 'Use at most 2 decimal places.',
        tooLarge: 'Discount must be between 0 and 100.',
      })
      return
    }

    addScaledIssue(ctx, ['discountValue'], item.discountValue, 2, MAX_AMOUNT_MINOR, {
      empty: 'Enter a discount.',
      negative: 'Discount cannot be negative.',
      invalid: 'Enter a valid discount.',
      decimals: 'Use at most 2 decimal places.',
      tooLarge: 'Discount is too large.',
    })
  })

export const invoiceFormSchema = z
  .object({
    businessName: z.string().trim().min(1, 'Enter a business name.').max(120, 'Business name is too long.'),
    businessEmail: requiredEmail('Enter a business email.', 'Enter a valid business email.'),
    businessPhone: optionalPhone('Enter a valid business phone number.'),
    businessAddress: z.string().trim().max(300, 'Business address is too long.'),
    taxId: z.string().trim().max(40, 'Tax identification number is too long.'),
    website: z
      .string()
      .trim()
      .max(200, 'Website is too long.')
      .refine(optionalWebsite, 'Enter a valid website.'),
    clientName: z.string().trim().min(1, 'Enter a client name.').max(120, 'Client name is too long.'),
    clientEmail: requiredEmail('Enter a client email.', 'Enter a valid client email.'),
    clientPhone: optionalPhone('Enter a valid client phone number.'),
    billingAddress: z.string().trim().max(300, 'Billing address is too long.'),
    number: z.string().trim().min(1, 'Enter an invoice number.').max(40, 'Invoice number is too long.'),
    issueDate: z.string().trim().min(1, 'Enter an issue date.'),
    dueDate: z.string().trim().min(1, 'Enter a due date.'),
    currency: z.enum(CURRENCY_CODES),
    paymentTerms: z.string().trim().max(80, 'Payment terms are too long.'),
    notes: z.string().trim().max(2000, 'Notes are too long.'),
    paymentInstructions: z.string().trim().max(2000, 'Payment instructions are too long.'),
    terms: z.string().trim().max(2000, 'Terms are too long.'),
    templateId: z.enum(TEMPLATE_IDS),
    logoDataUrl: z
      .string()
      .nullable()
      .refine((value) => value === null || value.startsWith('data:image/'), 'Choose a valid image logo.'),
    invoiceDiscountType: z.enum(DISCOUNT_TYPES),
    invoiceDiscountValue: z.string(),
    lineItems: z.array(lineItemSchema).min(1, 'Add at least one line item.'),
  })
  .superRefine((values, ctx) => {
    const issueDateValid = isIsoDate(values.issueDate)
    const dueDateValid = isIsoDate(values.dueDate)

    if (values.issueDate !== '' && !issueDateValid) {
      ctx.addIssue({
        code: 'custom',
        path: ['issueDate'],
        message: 'Enter a valid issue date.',
      })
    }

    if (values.dueDate !== '' && !dueDateValid) {
      ctx.addIssue({
        code: 'custom',
        path: ['dueDate'],
        message: 'Enter a valid due date.',
      })
    }

    if (issueDateValid && dueDateValid && values.dueDate < values.issueDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['dueDate'],
        message: 'Due date cannot be before the issue date.',
      })
    }

    if (values.invoiceDiscountType === 'percentage') {
      addScaledIssue(ctx, ['invoiceDiscountValue'], values.invoiceDiscountValue, 2, MAX_BASIS_POINTS, {
        empty: 'Enter an invoice discount.',
        negative: 'Invoice discount must be between 0 and 100.',
        invalid: 'Enter a valid invoice discount.',
        decimals: 'Use at most 2 decimal places.',
        tooLarge: 'Invoice discount must be between 0 and 100.',
      })
    }

    if (values.invoiceDiscountType === 'fixed') {
      addScaledIssue(ctx, ['invoiceDiscountValue'], values.invoiceDiscountValue, 2, MAX_AMOUNT_MINOR, {
        empty: 'Enter an invoice discount.',
        negative: 'Invoice discount cannot be negative.',
        invalid: 'Enter a valid invoice discount.',
        decimals: 'Use at most 2 decimal places.',
        tooLarge: 'Invoice discount is too large.',
      })
    }
  })

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>
export type InvoiceFormLineItem = InvoiceFormValues['lineItems'][number]

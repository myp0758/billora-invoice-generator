# Billora architecture

Status: Phase 6. Invoices are saved in IndexedDB, managed from the dashboard, downloaded as PDFs, and can be exported or restored from a versioned JSON backup. There is still no backend, account, or cloud sync.

Billora is a browser-only invoice generator. There is no account, no backend, and no network call required to create or store an invoice. Each browser keeps its own data.

## Repository assessment

The workspace was empty. Phase 1 started from the official Vite React TypeScript template (`create-vite` 9, React 19, TypeScript 7, Vite 8, Oxlint). The starter counter page, demo CSS, and demo assets were removed.

TypeScript is strict. The template did not set `"strict": true`, so that flag was added explicitly, along with `noUncheckedIndexedAccess`.

TypeScript 7 is configured with `erasableSyntaxOnly` and `verbatimModuleSyntax`. Domain states are string unions, not enums. Type-only imports use `import type`. TypeScript 7 also removed `baseUrl`, so the `@/` alias is mapped with `paths` only: `"@/*": ["./src/*"]`.

Installed ranges are in `package.json`. The lockfile resolves, among others, React 19.3, React Router 8.5, Vite 8.4, TypeScript 7.0, Tailwind CSS 4.3, Zustand 5.1, React Hook Form 7.93, Zod 4.6, jsPDF 4.2, idb 8.0, and Vitest 5.1.

## Dependency decisions

Named in the product spec and installed:

| Package | Role |
| --- | --- |
| `react`, `react-dom` | UI |
| `vite`, `@vitejs/plugin-react` | Dev server and production build |
| `typescript` | Strict static typing |
| `tailwindcss`, `@tailwindcss/vite` | Styling. The Vite plugin is the current Tailwind integration and replaces a PostCSS config. |
| `zustand` | Small client stores once screens need shared state. No store is created in Phase 1. |
| `react-hook-form` | Invoice form state |
| `zod` | Validation schemas shared by forms and other writers |
| `jspdf` | Client-side PDF generation |
| `lucide-react` | Icons |
| `vitest`, `jsdom` | Unit and component tests |
| `@testing-library/react` | Component tests written from the user's point of view |

Added because the named stack cannot work without them:

| Package | Why it is here |
| --- | --- |
| `react-router` | Landing, dashboard, and builder are separate screens. React Router lives in the `react-router` package. Routes will be lazy-loaded when those screens exist. |
| `@hookform/resolvers` | Connects a Zod schema to React Hook Form. Without it the two libraries do not share a validator. |
| `@testing-library/jest-dom` | DOM assertions such as `toBeInTheDocument()`. |
| `@testing-library/user-event` | Realistic typing and clicking in later workflow tests. |
| `idb` | Promise wrapper around IndexedDB. The database itself is still IndexedDB. Repositories will be the only callers. |

Not added, on purpose:

| Omitted | Reason |
| --- | --- |
| `date-fns` / `dayjs` | Invoice dates are `YYYY-MM-DD` strings. Formatting uses `Intl.DateTimeFormat`. |
| `uuid` | New ids come from `crypto.randomUUID()`. |
| `clsx`, `tailwind-merge` | Revisit in Phase 2 only if conditional classes become hard to read. |
| `jspdf-autotable` | PDF layout stays in our code so all three templates can share one generator. |
| `fake-indexeddb` | Development-only IndexedDB implementation used by persistence tests. |
| Currency or exchange-rate client | No conversion in the initial release. |
| ESLint | The Vite template lints with Oxlint. A second linter is redundant. |
| React Compiler | Left off. The template notes its cost in dev and production builds. |

`package-lock.json` is the lockfile and must stay in the repository. Use npm only.

## Folder structure

```text
src/
  app/                  Router and application shell
  components/
    ui/                 Shared controls (Phase 2)
    layout/             Shared chrome (Phase 2)
  features/
    dashboard/            Saved invoice list, summaries, search, and actions
    invoices/             Builder, detail, and edit screens
    business-profile/
    templates/
  hooks/
  lib/
    money/              Integer scales, formatting, and calculation engine.
  schemas/              Zod schemas (Phase 3)
  services/
    db/                 IndexedDB open, upgrades, and invoice repository
    pdf/                jsPDF invoice renderer and download helper
  store/                Zustand stores, added with the feature that needs them
  types/                Domain contracts
  utils/
  tests/
docs/
  ARCHITECTURE.md
```

UI components call feature code. Feature code calls `lib/money`, schemas, and services. Components do not reimplement totals, and they do not talk to IndexedDB directly.

## Domain model

An invoice stores copies of the business and client as they were when the invoice was saved. Editing the saved business profile later does not rewrite older invoices.

Stored invoice status is `draft`, `unpaid`, or `paid`. Overdue is not stored. An unpaid invoice is overdue when its `dueDate` is before today's local calendar date. The dashboard will count that derived set. A zero total is a valid invoice.

Dates that represent a calendar day are `YYYY-MM-DD`. Created and updated timestamps are ISO-8601 strings. Ids are UUID strings.

Line items keep a stable id so reordering does not lose identity.

`templateId` is data on the invoice. Changing it must not change any other field.

Logos are image data URLs on the business snapshot, or `null`. The upload UI will accept images only and reject files over 512 KB. Billora does not store payment card numbers, bank secrets, or account passwords.

## Money

All eight currencies use two decimal places in ISO 4217: USD, EUR, GBP, PKR, AED, SAR, CAD, AUD.

Amounts are integers in minor units. `1000` in USD is $10.00, and `1000` in PKR is Rs 10.00. Selecting a currency changes the symbol and formatting. It does not convert the number.

Quantities support three decimal places and are stored as integers scaled by 1000. `1.5` is `1500`.

Percentages for tax and discounts are basis points. `15%` is `1500`. The legal range is `0` through `10000`.

Formatting uses `Intl.NumberFormat` with the invoice currency and the runtime locale. The same formatted values are used on screen. PDF output will reuse them later.

The calculation engine will use integer arithmetic. Intermediate multiplication will use `bigint` where a product could leave the safe integer range, then round back to minor units. A total of zero is allowed. Negative quantities, negative prices, tax outside `0–100%`, and discounts that would push a line or the subtotal below zero are invalid.

### Calculation order

Prices are tax-exclusive. The engine, the live preview, and the PDF must all follow this order:

1. Reject invalid quantities, prices, tax rates, and discounts before any total is shown as final.
2. For each line, in this order:
   - Extension = round(quantity × unit price) to minor units.
   - Line discount = percentage of the extension, or a fixed minor-unit amount capped at the extension.
   - Line net = extension − line discount.
   - Line tax = round(line net × tax rate).
   - Line total = line net + line tax.
3. Subtotal = sum of line nets.
4. Line-discount total = sum of line discounts.
5. Tax total = sum of line taxes.
6. Invoice discount is applied to the subtotal, before tax:
   - Percentage: round(subtotal × rate).
   - Fixed: the fixed amount, capped at the subtotal.
7. If the subtotal is zero, adjusted tax is zero. Otherwise adjusted tax = round(tax total × (subtotal − invoice discount) / subtotal). The single ratio keeps a pre-tax invoice discount from leaving the original tax unchanged, without reallocating the discount onto every line.
8. Total = (subtotal − invoice discount) + adjusted tax.

Rounding is half away from zero, at each step above, in minor units. The engine will not round with binary floating-point `number` math.

`InvoiceCalculation` in `src/types/invoice.ts` is the only total shape the preview and the PDF are allowed to render.

## Templates

`minimal`, `professional`, and `modern` share the same invoice values and `InvoiceCalculation`. Each template is a view. The live preview on `/create` and `/invoices/:id` switches presentation only. Marketing samples on the landing page remain static illustrations.

PDF generation lives in `src/services/pdf`. It receives a saved invoice, recalculates totals with `calculateInvoice`, and draws the selected template with jsPDF. It does not screenshot the browser preview and it does not use a second set of financial formulas. The filename is `billora-invoice-<sanitized-number>.pdf`, for example `billora-invoice-INV-001.pdf`.

The PDF uses A4 pages, repeating table headings after a page break, wrapped descriptions and addresses, optional logo and payment text, and page numbers. Column widths follow the measured text so amounts do not run into descriptions. Totals are kept together when they would otherwise split. Standard Helvetica is used because embedding Plus Jakarta Sans would add a large font file to the PDF chunk. Currency symbols and dates still come from `formatMoney` and `formatInvoiceDate`.

jsPDF can render HTML through optional `html2canvas` and `dompurify` imports. Billora does not call that API. The production build leaves those packages external so they are not downloaded with the PDF chunk.

## Persistence

IndexedDB database name: `billora`. Version: `1`.

Object stores:

| Store | Contents |
| --- | --- |
| `invoices` | Saved invoices, including drafts. Keyed by invoice id. |
| `businessProfile` | Reserved for a reusable business profile. Version 1 creates the store and does not write it yet. |
| `preferences` | Reserved for default template and currency. Version 1 creates the store and does not write it yet. |

A draft is an invoice with status `draft`. There is no second draft store. Calculated totals are not stored. The dashboard, detail page, and PDF recalculate them from the saved line items and discounts.

`applyUpgrades` runs only the steps after the stored version. Version 1 creates the three stores and invoice indexes if they are missing. Existing stores are left in place. Reads validate each record against the `Invoice` contract. A corrupt record is left unchanged and reported. Create uses a new id and refuses to replace an existing record. Update writes the same id, keeps the original `createdAt`, and changes `updatedAt`. Failed opens, quota errors, and failed writes surface a visible error. The form keeps the user's entries.

The product UI tells the user that invoices stay in this browser, are not synced, and are not encrypted. Clearing site data removes them. A downloaded PDF is one copy. A JSON backup is the copy that can restore every saved invoice.

## Backup

Backup format name: `billora-backup`. Version: `1`.

```json
{
  "format": "billora-backup",
  "version": 1,
  "exportedAt": "2026-12-18T12:00:00.000Z",
  "invoices": []
}
```

The file contains invoice records only. It does not contain passwords, account tokens, or other browser data. Each invoice keeps its original id, timestamps, integer money fields, template, and logo data URL. Calculated totals are still not stored. The whole file is validated before IndexedDB is opened for writing. Malformed JSON, another format, another version, invalid invoices, invalid financial values, and duplicate ids or invoice numbers inside the file are rejected. Nothing is imported in those cases.

A valid file is summarized first. New invoices can be added without touching saved records. Records with the same id are replaced only after an explicit choice, and they keep the backup's id and creation time. A different saved invoice that already uses the same number is not overwritten. The chosen writes run in one IndexedDB transaction. If the saved set changes before the transaction commits, or if a write fails, the transaction aborts and no partial backup remains.

## Routing

`createBrowserRouter` owns the URL. `/` is the landing page and stays in the initial bundle. `/create`, `/dashboard`, `/invoices/:invoiceId`, and `/invoices/:invoiceId/edit` are lazy-loaded. Unknown paths render a short not-found page. PDF generation is imported only when a download starts, so the landing page does not load jsPDF.

A static host must return `index.html` for those paths. `public/_redirects` covers Netlify and Cloudflare Pages, `vercel.json` covers Vercel, and the production build copies `index.html` to `404.html` for hosts that use the 404 page as a fallback.

## Validation

Zod schemas live in `src/schemas` and feed React Hook Form through `@hookform/resolvers`. The invoice form schema covers business and client fields, invoice number, issue and due dates, line items, quantities, prices, taxes, discounts, and email addresses. Due date cannot be before issue date. Error text is attached to the field it describes.

The form stores field values as strings. `toInvoiceDraft` maps a valid form onto the Phase 1 `Invoice` contract: quantities become milli-units, prices become minor units, and percentages become basis points. That mapping is input normalization. Totals come only from `calculateInvoice`.

The builder also collects an invoice-level discount, payment instructions, terms, a business logo, and the selected template. A logo is a `data:image/*` URL or `null`. The upload checks the original file size against 512 KB and accepts PNG, JPEG, WebP, and GIF before reading the data URL. Saving a draft writes the invoice to IndexedDB. Editing maps the stored invoice back to form strings with `invoiceToFormValues`, then saves the same id. Live totals subscribe with `useWatch` instead of `watch()`, so the form does not use the React Hook Form API that Oxlint flags as incompatible with memoization.

A fixed discount larger than the line amount or the invoice subtotal is rejected with an error. It is not silently reduced. A discount equal to the eligible amount is valid and produces a zero net. `taxTotalMinor` is the tax after the invoice-discount ratio, so `total = subtotal − invoice discount + tax total`. Line tax amounts stay pre-adjustment. A zero subtotal sets adjusted tax to zero and does not divide.

## Testing

Vitest runs in jsdom. Phase 1 tests cover the shell render and the contracts that later phases must not silently change: currency list, two-decimal minor units, three template ids, integer scales, and the database name and version.

Later phases add calculation cases (including rounding, zero totals, and rejected negatives), schema tests, create/edit/duplicate/delete flows, IndexedDB tests with `fake-indexeddb`, template selection, and PDF output tests.

## Privacy and rendering

Invoice text is rendered as text, never as HTML. Logo sources must be `data:image/*` URLs produced by the upload control. PDF generation runs locally in the browser.

## Visual design

Tokens live in `src/index.css`. The palette is a cool light background (`#f4f7fd`), white surfaces, crisp ink, and one cobalt accent (`#1d4ed8`). Plus Jakarta Sans is self-hosted and used for both UI and headlines. Focus is a 2px accent outline. Marketing invoice previews are static illustrations and are not calculated by `src/lib/money`.

## Phase plan

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Tooling, folder structure, domain contracts, app shell | Done |
| 2 | Design system and landing page | Done |
| 3 | Invoice builder and Zod validation | Done |
| 4 | Calculation engine, live totals, and three invoice templates | Done |
| 5 | IndexedDB persistence, dashboard, invoice management, and PDF generation | Done |
| 6 | Backup and restore, accessibility, PDF polish, and deployment readiness | Done |

Each phase stays buildable on its own. Financial formulas stay in `src/lib/money`. PDF stays in `src/services/pdf`. Database access stays in `src/services/db`.

# Billora

Professional Invoices. Made Simple.

Billora is a free, browser-based invoice generator for freelancers and small businesses. There is no account, no backend, and no cloud sync. You can write an invoice, preview it in three templates, save it in this browser, manage it from a dashboard, download a PDF, and export a JSON backup.

## Features

- Business, client, line item, discount, tax, and payment details on one page.
- Integer money calculations shared by the editor, dashboard, and PDF.
- Minimal, Professional, and Modern templates.
- Local invoice storage with IndexedDB.
- Dashboard summaries, search, filters, status changes, and confirmed deletion.
- PDF download on this device.
- Versioned JSON backup and restore, with a review step before anything is written.
- Invoices stay in the browser that created them.

## Local storage

Saved invoices live only in this browser. Billora does not upload them and does not encrypt browser storage. Clearing this site’s data removes the invoices.

Download a backup from the dashboard when you want a copy you can keep. The file is named `billora-backup-YYYY-MM-DD.json`. It contains business details, client details, line items, and logo data, so store it somewhere private. Restoring a backup asks you to review conflicts before it writes. Matching invoice ids are not replaced unless you choose that action. A failed import does not leave part of the file saved.

A PDF is a separate copy you can send. It is not a full backup of every saved invoice.

## Requirements

- Node.js 22 or newer
- npm

Do not use pnpm or yarn. `package-lock.json` belongs in the repository. The app does not need environment variables.

## Scripts

```bash
npm install
npm run dev
npm run test
npm run typecheck
npm run lint
npm run build
npm run preview
```

`npm run dev` starts the Vite dev server. `npm run build` typechecks and writes a production bundle to `dist/`. `npm run preview` serves that bundle.

## Deployment

The production build is a static single-page app. The host must serve `index.html` for `/create`, `/dashboard`, `/invoices/:invoiceId`, and `/invoices/:invoiceId/edit`, including on refresh.

- Netlify and Cloudflare Pages can use `public/_redirects`.
- Vercel can use `vercel.json`.
- The build also copies `dist/index.html` to `dist/404.html` for hosts such as GitHub Pages that use the 404 page as a fallback.

No deployment URL is configured in this repository. Build success does not mean the site has been published.

Architecture decisions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

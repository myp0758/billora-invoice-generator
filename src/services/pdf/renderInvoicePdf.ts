import { jsPDF } from 'jspdf'
import type { Invoice } from '@/types'
import { buildPdfInvoiceModel, type PdfInvoiceModel } from './documentModel.ts'
import { pdfSafeText } from './pdfText.ts'

const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const MARGIN = 16
const CONTENT_BOTTOM = PAGE_HEIGHT - 18
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const LINE_HEIGHT = 5
const TABLE_HEADER_HEIGHT = 8

const INK: [number, number, number] = [16, 22, 40]
const MUTED: [number, number, number] = [92, 101, 120]
const ACCENT: [number, number, number] = [29, 78, 216]
const LINE: [number, number, number] = [228, 233, 242]
const PAPER: [number, number, number] = [244, 247, 253]
const WHITE: [number, number, number] = [255, 255, 255]

type Columns = {
  fontSize: number
  descWidth: number
  qtyRight: number
  priceRight: number
  amountRight: number
}

type Cursor = {
  doc: jsPDF
  y: number
  model: PdfInvoiceModel
  columns: Columns
}

function textWidth(doc: jsPDF, text: string, fontSize: number): number {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(fontSize)
  return doc.getTextWidth(pdfSafeText(text))
}

function layoutColumns(doc: jsPDF, lines: PdfInvoiceModel['lines']): Columns {
  const amountRight = PAGE_WIDTH - MARGIN
  let fontSize = 9

  function measure(labels: string[], header: string): number {
    const widest = labels.reduce(
      (max, label) => Math.max(max, textWidth(doc, label, fontSize)),
      textWidth(doc, header, fontSize),
    )
    return widest + 3
  }

  let amountWidth = measure(lines.map((line) => line.amountLabel), 'AMOUNT')
  let priceWidth = measure(lines.map((line) => line.unitPriceLabel), 'PRICE')
  let qtyWidth = measure(lines.map((line) => line.quantityLabel), 'QTY')
  let descWidth = CONTENT_WIDTH - amountWidth - priceWidth - qtyWidth - 6

  if (descWidth < 56) {
    fontSize = 8
    amountWidth = measure(lines.map((line) => line.amountLabel), 'AMOUNT')
    priceWidth = measure(lines.map((line) => line.unitPriceLabel), 'PRICE')
    qtyWidth = measure(lines.map((line) => line.quantityLabel), 'QTY')
    descWidth = CONTENT_WIDTH - amountWidth - priceWidth - qtyWidth - 6
  }

  if (descWidth < 42) {
    fontSize = 7
    amountWidth = measure(lines.map((line) => line.amountLabel), 'AMOUNT')
    priceWidth = measure(lines.map((line) => line.unitPriceLabel), 'PRICE')
    qtyWidth = measure(lines.map((line) => line.quantityLabel), 'QTY')
    descWidth = CONTENT_WIDTH - amountWidth - priceWidth - qtyWidth - 6
  }

  // Keep the money columns at the measured text width. Shrinking them would overlap amounts.
  if (descWidth < 28) {
    descWidth = 28
  }

  return {
    fontSize,
    descWidth,
    amountRight,
    priceRight: amountRight - amountWidth - 2,
    qtyRight: amountRight - amountWidth - priceWidth - 4,
  }
}

function setColor(doc: jsPDF, color: [number, number, number], target: 'text' | 'fill' | 'draw'): void {
  if (target === 'text') {
    doc.setTextColor(color[0], color[1], color[2])
    return
  }

  if (target === 'fill') {
    doc.setFillColor(color[0], color[1], color[2])
    return
  }

  doc.setDrawColor(color[0], color[1], color[2])
}

function wrapText(doc: jsPDF, text: string, width: number, size: number, style: 'normal' | 'bold'): string[] {
  doc.setFont('helvetica', style)
  doc.setFontSize(size)
  const wrapped = doc.splitTextToSize(pdfSafeText(text), width)
  if (!Array.isArray(wrapped)) {
    return [pdfSafeText(text)]
  }

  const lines: string[] = []
  for (const line of wrapped) {
    if (typeof line === 'string') {
      lines.push(line)
    }
  }

  return lines.length > 0 ? lines : ['']
}

function drawPageChrome(cursor: Cursor): void {
  const { doc, model } = cursor

  if (model.templateId === 'modern') {
    setColor(doc, ACCENT, 'fill')
    doc.rect(0, 0, 4, PAGE_HEIGHT, 'F')
  }

  if (model.templateId === 'professional') {
    setColor(doc, INK, 'fill')
    doc.rect(0, 0, PAGE_WIDTH, 8, 'F')
  }
}

function addPage(cursor: Cursor, repeatTableHeader: boolean): void {
  cursor.doc.addPage()
  cursor.y = MARGIN + (cursor.model.templateId === 'professional' ? 4 : 0)
  drawPageChrome(cursor)
  setColor(cursor.doc, MUTED, 'text')
  cursor.doc.setFont('helvetica', 'normal')
  cursor.doc.setFontSize(9)
  cursor.doc.text(pdfSafeText(`${cursor.model.number} · continued`), MARGIN, cursor.y)
  cursor.y += 8

  if (repeatTableHeader) {
    drawTableHeader(cursor)
  }
}

function ensureSpace(cursor: Cursor, height: number, repeatTableHeader = false): void {
  if (cursor.y + height <= CONTENT_BOTTOM) {
    return
  }

  addPage(cursor, repeatTableHeader)
}

function drawWrapped(
  cursor: Cursor,
  text: string,
  x: number,
  width: number,
  options?: { size?: number; style?: 'normal' | 'bold'; color?: [number, number, number]; align?: 'left' | 'right' },
): number {
  const size = options?.size ?? 10
  const style = options?.style ?? 'normal'
  const lines = wrapText(cursor.doc, text, width, size, style)
  cursor.doc.setFont('helvetica', options?.style ?? 'normal')
  cursor.doc.setFontSize(size)
  setColor(cursor.doc, options?.color ?? INK, 'text')

  for (const line of lines) {
    ensureSpace(cursor, LINE_HEIGHT)
    if (options?.align === 'right') {
      cursor.doc.text(line, x, cursor.y, { align: 'right' })
    } else {
      cursor.doc.text(line, x, cursor.y)
    }
    cursor.y += LINE_HEIGHT
  }

  return lines.length
}

function logoFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' | 'GIF' | null {
  if (dataUrl.startsWith('data:image/png')) {
    return 'PNG'
  }
  if (dataUrl.startsWith('data:image/jpeg')) {
    return 'JPEG'
  }
  if (dataUrl.startsWith('data:image/webp')) {
    return 'WEBP'
  }
  if (dataUrl.startsWith('data:image/gif')) {
    return 'GIF'
  }
  return null
}

function drawLogo(cursor: Cursor, x: number, y: number): number {
  const dataUrl = cursor.model.logoDataUrl
  if (!dataUrl) {
    return 0
  }

  const format = logoFormat(dataUrl)
  if (!format) {
    return 0
  }

  try {
    cursor.doc.addImage(dataUrl, format, x, y, 16, 16)
    return 18
  } catch {
    return 0
  }
}

function drawTableHeader(cursor: Cursor): void {
  const { doc } = cursor
  ensureSpace(cursor, TABLE_HEADER_HEIGHT + 2)
  setColor(doc, cursor.model.templateId === 'minimal' ? WHITE : PAPER, 'fill')
  if (cursor.model.templateId !== 'minimal') {
    doc.rect(MARGIN, cursor.y - 4, CONTENT_WIDTH, TABLE_HEADER_HEIGHT, 'F')
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  setColor(doc, MUTED, 'text')
  doc.text('DESCRIPTION', MARGIN, cursor.y)
  doc.text('QTY', cursor.columns.qtyRight, cursor.y, { align: 'right' })
  doc.text('PRICE', cursor.columns.priceRight, cursor.y, { align: 'right' })
  doc.text('AMOUNT', cursor.columns.amountRight, cursor.y, { align: 'right' })
  cursor.y += 3
  setColor(doc, LINE, 'draw')
  doc.line(MARGIN, cursor.y, PAGE_WIDTH - MARGIN, cursor.y)
  cursor.y += 5
}

function drawLines(cursor: Cursor): void {
  drawTableHeader(cursor)

  for (const line of cursor.model.lines) {
    const descriptionLines = wrapText(cursor.doc, line.description, cursor.columns.descWidth, cursor.columns.fontSize, 'normal')
    const rowHeight = Math.max(descriptionLines.length, 1) * LINE_HEIGHT + 3
    ensureSpace(cursor, rowHeight, true)

    const rowTop = cursor.y
    cursor.doc.setFont('helvetica', 'normal')
    cursor.doc.setFontSize(cursor.columns.fontSize)
    setColor(cursor.doc, INK, 'text')

    descriptionLines.forEach((text, index) => {
      cursor.doc.text(text, MARGIN, rowTop + index * LINE_HEIGHT)
    })

    cursor.doc.text(pdfSafeText(line.quantityLabel), cursor.columns.qtyRight, rowTop, { align: 'right' })
    cursor.doc.text(pdfSafeText(line.unitPriceLabel), cursor.columns.priceRight, rowTop, { align: 'right' })
    cursor.doc.text(pdfSafeText(line.amountLabel), cursor.columns.amountRight, rowTop, { align: 'right' })
    cursor.y = rowTop + rowHeight
    setColor(cursor.doc, LINE, 'draw')
    cursor.doc.line(MARGIN, cursor.y - 2, PAGE_WIDTH - MARGIN, cursor.y - 2)
  }
}

function notesBlocks(model: PdfInvoiceModel): Array<{ label: string; value: string }> {
  return [
    model.notes ? { label: 'Notes', value: model.notes } : null,
    model.paymentTerms ? { label: 'Payment terms', value: model.paymentTerms } : null,
    model.paymentInstructions ? { label: 'Payment instructions', value: model.paymentInstructions } : null,
    model.terms ? { label: 'Terms', value: model.terms } : null,
  ].filter((block) => block !== null)
}

function drawTotals(cursor: Cursor): void {
  const rows: Array<[string, string, boolean]> = [
    ['Subtotal', cursor.model.totals.subtotal, false],
    ['Line discounts', cursor.model.totals.lineDiscounts, false],
    ['Invoice discount', cursor.model.totals.invoiceDiscount, false],
    ['Tax', cursor.model.totals.tax, false],
    ['Total', cursor.model.totals.total, true],
  ]
  const labelWidth = Math.max(...rows.map(([label]) => textWidth(cursor.doc, label, 9)))
  const valueWidth = Math.max(...rows.map(([, value]) => textWidth(cursor.doc, value, 12)))
  const boxWidth = Math.min(CONTENT_WIDTH, Math.max(78, labelWidth + valueWidth + 12))
  const stacked = labelWidth + valueWidth + 8 > boxWidth
  const blockHeight = rows.reduce((height, [, , emphasize]) => height + (stacked ? 11 : emphasize ? 8 : 6), 4)
  const boxX = PAGE_WIDTH - MARGIN - boxWidth
  ensureSpace(cursor, blockHeight)

  if (cursor.model.templateId === 'professional') {
    setColor(cursor.doc, PAPER, 'fill')
    cursor.doc.rect(boxX - 4, cursor.y - 4, boxWidth + 4, blockHeight, 'F')
  }

  for (const [label, value, emphasize] of rows) {
    cursor.doc.setFont('helvetica', emphasize ? 'bold' : 'normal')
    cursor.doc.setFontSize(emphasize ? 12 : 9)
    setColor(cursor.doc, emphasize ? INK : MUTED, 'text')
    cursor.doc.text(label, boxX, cursor.y)
    setColor(cursor.doc, INK, 'text')
    if (stacked) {
      cursor.y += 5
    }
    cursor.doc.text(pdfSafeText(value), PAGE_WIDTH - MARGIN, cursor.y, { align: 'right' })
    cursor.y += emphasize ? 8 : 6
  }
}

function drawNotes(cursor: Cursor): void {
  for (const block of notesBlocks(cursor.model)) {
    const lines = wrapText(cursor.doc, block.value, CONTENT_WIDTH, 9, 'normal')
    ensureSpace(cursor, 8 + lines.length * LINE_HEIGHT)
    cursor.doc.setFont('helvetica', 'bold')
    cursor.doc.setFontSize(9)
    setColor(cursor.doc, INK, 'text')
    cursor.doc.text(block.label, MARGIN, cursor.y)
    cursor.y += 5
    drawWrapped(cursor, block.value, MARGIN, CONTENT_WIDTH, { size: 9, color: MUTED })
    cursor.y += 3
  }
}

function drawParties(cursor: Cursor): void {
  const leftWidth = 100
  const rightX = PAGE_WIDTH - MARGIN
  const startY = cursor.y

  cursor.doc.setFont('helvetica', 'bold')
  cursor.doc.setFontSize(8)
  setColor(cursor.doc, MUTED, 'text')
  cursor.doc.text('BILL TO', MARGIN, cursor.y)
  cursor.doc.text('DETAILS', rightX, cursor.y, { align: 'right' })
  cursor.y += 6

  const clientStart = cursor.y
  drawWrapped(cursor, cursor.model.clientName, MARGIN, leftWidth, { size: 11, style: 'bold' })
  for (const line of cursor.model.clientLines) {
    drawWrapped(cursor, line, MARGIN, leftWidth, { size: 9, color: MUTED })
  }
  const afterClient = cursor.y

  cursor.y = clientStart
  const details = [
    `Issued ${cursor.model.issueDateLabel}`,
    `Due ${cursor.model.dueDateLabel}`,
    `Currency ${cursor.model.currency}`,
    cursor.model.statusLabel,
  ]
  for (const line of details) {
    ensureSpace(cursor, LINE_HEIGHT)
    cursor.doc.setFont('helvetica', 'normal')
    cursor.doc.setFontSize(9)
    setColor(cursor.doc, INK, 'text')
    cursor.doc.text(pdfSafeText(line), rightX, cursor.y, { align: 'right' })
    cursor.y += LINE_HEIGHT
  }

  cursor.y = Math.max(afterClient, cursor.y, startY) + 6
}

function drawBusinessBlock(cursor: Cursor, textColor: [number, number, number], mutedColor: [number, number, number]): void {
  const logoOffset = drawLogo(cursor, MARGIN, cursor.y)
  if (logoOffset > 0) {
    cursor.y += logoOffset
  }

  drawWrapped(cursor, cursor.model.businessName, MARGIN, CONTENT_WIDTH, {
    size: 16,
    style: 'bold',
    color: textColor,
  })

  for (const line of cursor.model.businessLines) {
    drawWrapped(cursor, line, MARGIN, CONTENT_WIDTH, { size: 9, color: mutedColor })
  }
}

function drawFirstHeader(cursor: Cursor): void {
  const { doc, model } = cursor

  if (model.templateId === 'professional') {
    const hasLogo = model.logoDataUrl !== null
    const textX = hasLogo ? MARGIN + 20 : MARGIN
    const numberWidth = 62
    const nameWidth = Math.max(48, PAGE_WIDTH - MARGIN - numberWidth - 8 - textX)
    const nameLines = wrapText(doc, model.businessName, nameWidth, 16, 'bold').slice(0, 4)
    const numberLines = wrapText(doc, model.number, numberWidth, 12, 'bold').slice(0, 3)
    const headerHeight = Math.max(40, 22 + Math.max(nameLines.length, numberLines.length) * 6 + (hasLogo ? 6 : 0))
    setColor(doc, INK, 'fill')
    doc.rect(0, 0, PAGE_WIDTH, headerHeight, 'F')
    if (hasLogo) {
      drawLogo(cursor, MARGIN, 14)
    }
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    setColor(doc, [210, 216, 230], 'text')
    doc.text('FROM', textX, 14)
    doc.text('INVOICE', PAGE_WIDTH - MARGIN, 14, { align: 'right' })
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    setColor(doc, WHITE, 'text')
    nameLines.forEach((line, index) => {
      doc.text(line, textX, 22 + index * 6)
    })
    doc.setFontSize(12)
    numberLines.forEach((line, index) => {
      doc.text(line, PAGE_WIDTH - MARGIN, 22 + index * 5, { align: 'right' })
    })
    const dateY = 22 + numberLines.length * 5 + 2
    if (dateY < headerHeight - 4) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      setColor(doc, [210, 216, 230], 'text')
      doc.text(pdfSafeText(`Issued ${model.issueDateLabel}`), PAGE_WIDTH - MARGIN, dateY, { align: 'right' })
      doc.text(pdfSafeText(`Due ${model.dueDateLabel}`), PAGE_WIDTH - MARGIN, dateY + 5, { align: 'right' })
    }
    cursor.y = headerHeight + 8
    for (const line of model.businessLines) {
      drawWrapped(cursor, line, MARGIN, CONTENT_WIDTH, { size: 9, color: MUTED })
    }
    cursor.y += 4
    return
  }

  if (model.templateId === 'modern') {
    cursor.y = MARGIN
    drawWrapped(cursor, `INVOICE ${model.number}`, MARGIN, CONTENT_WIDTH, {
      size: 8,
      style: 'bold',
      color: ACCENT,
    })
    cursor.y += 3
    drawWrapped(cursor, model.clientName, MARGIN, CONTENT_WIDTH, { size: 16, style: 'bold' })
    for (const line of model.clientLines) {
      drawWrapped(cursor, line, MARGIN, CONTENT_WIDTH, { size: 9, color: MUTED })
    }
    cursor.y += 4
    setColor(doc, LINE, 'draw')
    doc.line(MARGIN, cursor.y, PAGE_WIDTH - MARGIN, cursor.y)
    cursor.y += 8
    drawBusinessBlock(cursor, INK, MUTED)
    cursor.y += 4
    return
  }

  cursor.y = MARGIN
  let numberSize = 12
  cursor.doc.setFont('helvetica', 'bold')
  cursor.doc.setFontSize(numberSize)
  let numberWidth = cursor.doc.getTextWidth(pdfSafeText(model.number))
  while (numberWidth > 72 && numberSize > 9) {
    numberSize -= 1
    cursor.doc.setFontSize(numberSize)
    numberWidth = cursor.doc.getTextWidth(pdfSafeText(model.number))
  }
  const numberColumn = Math.min(Math.max(numberWidth + 4, 40), 76)
  const nameWidth = CONTENT_WIDTH - numberColumn - 8
  const logoOffset = drawLogo(cursor, MARGIN, cursor.y)
  if (logoOffset > 0) {
    cursor.y += logoOffset
  }
  const nameTop = cursor.y
  drawWrapped(cursor, cursor.model.businessName, MARGIN, nameWidth, {
    size: 16,
    style: 'bold',
    color: INK,
  })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  setColor(doc, MUTED, 'text')
  doc.text('INVOICE', PAGE_WIDTH - MARGIN, nameTop, { align: 'right' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(numberSize)
  setColor(doc, INK, 'text')
  const numberLines = wrapText(doc, model.number, numberColumn, numberSize, 'bold').slice(0, 3)
  numberLines.forEach((line, index) => {
    doc.text(line, PAGE_WIDTH - MARGIN, nameTop + 6 + index * 5, { align: 'right' })
  })
  cursor.y = Math.max(cursor.y, nameTop + 6 + numberLines.length * 5)
  for (const line of cursor.model.businessLines) {
    drawWrapped(cursor, line, MARGIN, CONTENT_WIDTH, { size: 9, color: MUTED })
  }
  cursor.y += 4
  setColor(doc, LINE, 'draw')
  doc.line(MARGIN, cursor.y, PAGE_WIDTH - MARGIN, cursor.y)
  cursor.y += 8
}

function drawModernFooterTotal(cursor: Cursor): void {
  ensureSpace(cursor, 16)
  setColor(cursor.doc, INK, 'fill')
  cursor.doc.rect(0, cursor.y, PAGE_WIDTH, 16, 'F')
  cursor.doc.setFont('helvetica', 'normal')
  cursor.doc.setFontSize(8)
  setColor(cursor.doc, [210, 216, 230], 'text')
  cursor.doc.text(pdfSafeText(`${cursor.model.currency} TOTAL`), PAGE_WIDTH - MARGIN, cursor.y + 6, { align: 'right' })
  cursor.doc.setFont('helvetica', 'bold')
  cursor.doc.setFontSize(12)
  setColor(cursor.doc, WHITE, 'text')
  cursor.doc.text(pdfSafeText(cursor.model.totals.total), PAGE_WIDTH - MARGIN, cursor.y + 12, { align: 'right' })
  cursor.y += 20
}

function drawPageNumbers(doc: jsPDF): void {
  const pages = doc.getNumberOfPages()

  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    setColor(doc, MUTED, 'text')
    doc.text(`Page ${page} of ${pages}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 8, { align: 'center' })
  }
}

export function renderInvoicePdf(invoice: Invoice): jsPDF {
  const model = buildPdfInvoiceModel(invoice)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: false })
  const cursor: Cursor = { doc, y: MARGIN, model, columns: layoutColumns(doc, model.lines) }

  drawPageChrome(cursor)
  drawFirstHeader(cursor)

  if (model.templateId !== 'modern') {
    drawParties(cursor)
  } else {
    drawWrapped(
      cursor,
      `Issued ${model.issueDateLabel}  ·  Due ${model.dueDateLabel}  ·  ${model.currency}  ·  ${model.statusLabel}`,
      MARGIN,
      CONTENT_WIDTH,
      { size: 9, color: MUTED },
    )
    cursor.y += 3
  }

  drawLines(cursor)
  cursor.y += 4
  drawTotals(cursor)
  cursor.y += 6
  drawNotes(cursor)

  if (model.templateId === 'modern') {
    drawModernFooterTotal(cursor)
  }

  drawPageNumbers(doc)
  return doc
}

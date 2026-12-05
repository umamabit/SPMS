import PDFDocument from 'pdfkit';

export const pkr = (n: number) => `Rs ${n.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const ymd = (d: Date | string) => new Date(d).toISOString().slice(0, 10);

/** Render a PDF with pdfkit and collect it into a Buffer. */
export function renderPdf(build: (doc: PDFKit.PDFDocument) => void, options: PDFKit.PDFDocumentOptions = { size: 'A4', margin: 48 }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument(options);
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    build(doc);
    doc.end();
  });
}

export interface Column {
  key: string;
  header: string;
  width?: number;
  align?: 'left' | 'right';
  format?: 'money' | 'date' | 'number';
}

export function formatCell(v: unknown, c: Column): string {
  if (v === null || v === undefined || v === '') return '';
  if (c.format === 'money') return pkr(Number(v));
  if (c.format === 'date') return ymd(v as string);
  return String(v);
}

/** Simple paginated table. */
export function drawTable(doc: PDFKit.PDFDocument, columns: Column[], rows: Record<string, unknown>[]) {
  const left = doc.page.margins.left;
  const usable = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const fixed = columns.reduce((s, c) => s + (c.width ?? 0), 0);
  const flex = columns.filter((c) => !c.width).length;
  const widths = columns.map((c) => c.width ?? (usable - fixed) / Math.max(1, flex));
  const header = () => {
    const y = doc.y;
    doc.rect(left, y - 2, usable, 16).fill('#e2e8f0').fillColor('#0f172a').font('Helvetica-Bold').fontSize(8);
    let x = left;
    columns.forEach((c, i) => {
      doc.text(c.header, x + 3, y + 2, { width: widths[i] - 6, align: c.align ?? (c.format === 'money' || c.format === 'number' ? 'right' : 'left'), lineBreak: false });
      x += widths[i];
    });
    doc.y = y + 18;
    doc.font('Helvetica').fontSize(8);
  };
  header();
  for (const r of rows) {
    const cells = columns.map((c) => formatCell(r[c.key], c));
    const h = Math.max(...cells.map((t, i) => doc.heightOfString(t, { width: widths[i] - 6 }))) + 4;
    if (doc.y + h > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      header();
    }
    const y = doc.y;
    let x = left;
    cells.forEach((t, i) => {
      const c = columns[i];
      doc.fillColor('#111827').text(t, x + 3, y + 2, { width: widths[i] - 6, align: c.align ?? (c.format === 'money' || c.format === 'number' ? 'right' : 'left') });
      x += widths[i];
    });
    doc.moveTo(left, y + h).lineTo(left + usable, y + h).strokeColor('#e5e7eb').lineWidth(0.5).stroke();
    doc.y = y + h + 1;
  }
}

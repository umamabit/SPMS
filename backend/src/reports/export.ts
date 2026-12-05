import ExcelJS from 'exceljs';
import { drawTable, formatCell, renderPdf } from '../common/pdf';
import { Report } from './reports.service';

export async function toXlsx(r: Report): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(r.title.slice(0, 31));
  ws.addRow([r.title]).font = { bold: true, size: 14 };
  if (r.subtitle) ws.addRow([r.subtitle]);
  ws.addRow([]);
  const header = ws.addRow(r.columns.map((c) => c.header));
  header.font = { bold: true };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  for (const row of r.rows) {
    ws.addRow(r.columns.map((c) => {
      const v = row[c.key];
      if (v === null || v === undefined) return '';
      if (c.format === 'date') return new Date(v as string);
      return v as ExcelJS.CellValue;
    }));
  }
  if (r.totals) {
    const t = ws.addRow(r.columns.map((c, i) => (i === 0 ? 'TOTAL' : c.format === 'money' && typeof r.totals![c.key] === 'number' ? r.totals![c.key] : '')) as ExcelJS.CellValue[]);
    t.font = { bold: true };
  }
  r.columns.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    col.width = Math.max(12, c.header.length + 4, c.format === 'money' ? 16 : 0, !c.width ? 28 : 0);
    if (c.format === 'money') col.numFmt = '#,##0.00';
    if (c.format === 'date') col.numFmt = 'yyyy-mm-dd';
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function toPdf(r: Report, societyName: string): Promise<Buffer> {
  return renderPdf((doc) => {
    doc.fillColor('#065f46').font('Helvetica-Bold').fontSize(10).text(societyName);
    doc.fillColor('#0f172a').fontSize(16).text(r.title);
    doc.font('Helvetica').fontSize(9).fillColor('#64748b').text(`${r.subtitle ?? ''}   ·   Generated ${new Date().toLocaleString('en-PK')}`);
    doc.moveDown();
    drawTable(doc, r.columns, r.rows);
    if (r.totals) {
      doc.moveDown(0.5).font('Helvetica-Bold').fontSize(9).fillColor('#0f172a');
      const parts = Object.entries(r.totals).map(([k, v]) => {
        const col = r.columns.find((c) => c.key === k);
        return `${col?.header ?? k}: ${col ? formatCell(v, col) : String(v)}`;
      });
      doc.text(`Totals — ${parts.join('   ·   ')}`, doc.page.margins.left);
    }
  }, { size: 'A4', layout: 'landscape', margin: 36 });
}

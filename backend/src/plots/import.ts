import { PlotAttribute, PlotCategory, SizeUnit } from '@prisma/client';
import ExcelJS from 'exceljs';

export const IMPORT_COLUMNS = ['Phase', 'Block', 'Plot Number', 'Size', 'Size Unit', 'Category', 'Attributes', 'Base Price', 'Extra Charges'] as const;

export interface ImportRow {
  row: number;
  phase: string;
  block: string;
  plotNumber: string;
  size: number;
  sizeUnit: SizeUnit;
  category: PlotCategory;
  attributes: PlotAttribute[];
  basePrice: number;
  extraCharges: number;
}

const cellText = (v: ExcelJS.CellValue): string => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object' && 'result' in v) return String(v.result ?? '');
  if (typeof v === 'object' && 'richText' in v) return v.richText.map((r) => r.text).join('');
  return String(v).trim();
};

const norm = (s: string) => s.trim().toUpperCase().replace(/[\s-]+/g, '_');

/** Parse an import workbook. Returns valid rows and per-row validation errors. */
export async function parsePlotWorkbook(buffer: Buffer): Promise<{ rows: ImportRow[]; errors: { row: number; message: string }[] }> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return { rows: [], errors: [{ row: 0, message: 'Workbook has no sheets' }] };

  const header = (ws.getRow(1).values as ExcelJS.CellValue[]).slice(1).map((v) => cellText(v).toLowerCase());
  const col = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c, header.indexOf(c.toLowerCase()) + 1])) as Record<(typeof IMPORT_COLUMNS)[number], number>;
  const missing = IMPORT_COLUMNS.filter((c) => c !== 'Attributes' && c !== 'Extra Charges' && !col[c]);
  if (missing.length) return { rows: [], errors: [{ row: 1, message: `Missing columns: ${missing.join(', ')}` }] };

  const rows: ImportRow[] = [];
  const errors: { row: number; message: string }[] = [];
  ws.eachRow((r, n) => {
    if (n === 1) return;
    const get = (c: (typeof IMPORT_COLUMNS)[number]) => (col[c] ? cellText(r.getCell(col[c]).value) : '');
    const phase = get('Phase'), block = get('Block'), plotNumber = get('Plot Number');
    if (!phase && !block && !plotNumber) return; // blank line
    const size = Number(get('Size')), basePrice = Number(get('Base Price')), extraCharges = Number(get('Extra Charges') || 0);
    const sizeUnit = norm(get('Size Unit')) as SizeUnit;
    const category = norm(get('Category')) as PlotCategory;
    const attributes = get('Attributes').split(/[,;]/).map(norm).filter(Boolean) as PlotAttribute[];
    const problems: string[] = [];
    if (!phase || !block || !plotNumber) problems.push('Phase, Block and Plot Number are required');
    if (!(size > 0)) problems.push('Size must be a positive number');
    if (!Object.values(SizeUnit).includes(sizeUnit)) problems.push(`Size Unit must be one of ${Object.values(SizeUnit).join('/')}`);
    if (!Object.values(PlotCategory).includes(category)) problems.push(`Category must be one of ${Object.values(PlotCategory).join('/')}`);
    const badAttr = attributes.filter((a) => !Object.values(PlotAttribute).includes(a));
    if (badAttr.length) problems.push(`Unknown attributes: ${badAttr.join(', ')}`);
    if (!(basePrice >= 0) || Number.isNaN(basePrice)) problems.push('Base Price must be a number');
    if (!(extraCharges >= 0)) problems.push('Extra Charges must be a number');
    if (problems.length) errors.push({ row: n, message: problems.join('; ') });
    else rows.push({ row: n, phase, block, plotNumber, size, sizeUnit, category, attributes, basePrice, extraCharges });
  });
  return { rows, errors };
}

export async function buildTemplate(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Plots');
  ws.addRow([...IMPORT_COLUMNS]);
  ws.addRow(['Phase 1', 'A', '101', 5, 'MARLA', 'RESIDENTIAL', 'CORNER, PARK_FACING', 2500000, 150000]);
  ws.getRow(1).font = { bold: true };
  ws.columns.forEach((c) => (c.width = 18));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

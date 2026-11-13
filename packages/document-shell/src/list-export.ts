import { utils, writeFile } from 'xlsx';

const DEFAULT_SHEET = 'List';

function sanitizeSheetName(name: string): string {
  const trimmed = name.replace(/[\\/*?:[\]]/g, '').slice(0, 31);
  return trimmed || DEFAULT_SHEET;
}

/**
 * Download list rows as a real `.xlsx` workbook (SheetJS).
 */
export function downloadListAsXlsx(
  filename: string,
  headers: readonly string[],
  rows: readonly (readonly string[])[],
  sheetName = DEFAULT_SHEET,
): void {
  const aoa: string[][] = [[...headers], ...rows.map((row) => [...row])];
  const ws = utils.aoa_to_sheet(aoa);
  const wb = utils.book_new();
  utils.book_append_sheet(wb, ws, sanitizeSheetName(sheetName));
  const outName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  writeFile(wb, outName);
}

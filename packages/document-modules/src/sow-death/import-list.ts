import type { DocumentRecord } from '@dt/document-schema';
import type {
  ImportListFromFileRequest,
  ImportListFromFileResult,
  MemoryImportListHandler,
} from '@dt/document-shell/runtime';
import { read, utils } from 'xlsx';

/** Demo template headers (zh / en) → list field keys. */
const TEMPLATE_HEADER_TO_KEY: Record<string, string> = {
  母猪批次: 'batch',
  'Sow batch': 'batch',
  单据号: 'docNo',
  'Doc no.': 'docNo',
  死亡日期: 'deathDate',
  'Death date': 'deathDate',
  死亡类型: 'deathType',
  'Death type': 'deathType',
};

function rowIsEmpty(cells: readonly unknown[]): boolean {
  return cells.every((cell) => !String(cell ?? '').trim());
}

function recordFromRow(
  headers: readonly string[],
  cells: readonly unknown[],
): DocumentRecord | null {
  const values: Record<string, string> = {};
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i]?.trim();
    if (!header) continue;
    const key = TEMPLATE_HEADER_TO_KEY[header];
    if (!key) continue;
    values[key] = String(cells[i] ?? '').trim();
  }
  if (!values.docNo && !values.batch) return null;

  const line = {
    batch: values.batch ?? '',
    earTag: values.earTag ?? '',
    deathType: values.deathType ?? '',
    deathReason: values.deathReason ?? '',
    weightKg: values.weightKg ? Number(values.weightKg) : 0,
  };

  return {
    docNo: values.docNo ?? '-- --',
    deathDate: values.deathDate ?? '',
    batch: values.batch ?? '',
    deathType: values.deathType ?? '',
    deathReason: values.deathReason ?? '',
    audited: false,
    lines: [line],
  };
}

/**
 * Example business import: parse the module template xlsx and append list rows.
 * Production hosts should implement the same contract on BFF-backed ports.
 */
export const importSowDeathListFromFile: MemoryImportListHandler = async (
  request: ImportListFromFileRequest,
  ctx,
): Promise<ImportListFromFileResult> => {
  const buffer = await request.file.arrayBuffer();
  const workbook = read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Workbook has no sheets');
  }
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Workbook sheet "${sheetName}" is missing`);
  }
  const aoa = utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  });
  if (aoa.length < 2) {
    return {
      importedCount: 0,
      outcome: 'warning',
      messageKey: 'documents.modules.sowDeath.importEmpty',
    };
  }

  const headerRow = aoa[0]!.map((cell) => String(cell ?? '').trim());
  const records: DocumentRecord[] = [];
  for (let i = 1; i < aoa.length; i++) {
    const row = aoa[i]!;
    if (rowIsEmpty(row)) continue;
    const record = recordFromRow(headerRow, row);
    if (record) records.push(record);
  }

  const importedCount = ctx.appendRecords(records);
  if (importedCount === 0) {
    return {
      importedCount: 0,
      outcome: 'warning',
      messageKey: 'documents.modules.sowDeath.importEmpty',
    };
  }
  return {
    importedCount,
    outcome: 'success',
    messageKey: 'documents.modules.sowDeath.importSuccess',
    messageParams: { count: importedCount },
  };
};
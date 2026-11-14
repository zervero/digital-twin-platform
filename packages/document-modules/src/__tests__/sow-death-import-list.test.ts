import { describe, expect, it } from 'vitest';
import { utils, write } from 'xlsx';

import type { DocumentRecord } from '@dt/document-schema';

import { importSowDeathListFromFile } from '../sow-death/import-list.js';

describe('importSowDeathListFromFile', () => {
  it('parses template rows and appends via port context', async () => {
    const ws = utils.aoa_to_sheet([
      ['单据号', '母猪批次', '死亡日期', '死亡类型'],
      ['209912310001', 'p9999', '2029-12-31', '死亡'],
    ]);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, 'Template');
    const buffer = write(wb, { bookType: 'xlsx', type: 'array' });
    const file = new File([buffer], 'import.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const appended: DocumentRecord[] = [];
    const result = await importSowDeathListFromFile(
      {
        file,
        definitionId: 'sow-death',
        definition: { id: 'sow-death' } as never,
      },
      {
        appendRecords(rows) {
          appended.push(...rows);
          return rows.length;
        },
      },
    );

    expect(result.importedCount).toBe(1);
    expect(result.outcome).toBe('success');
    expect(result.messageKey).toBe('documents.modules.sowDeath.importSuccess');
    expect(appended[0]?.docNo).toBe('209912310001');
    expect(appended[0]?.batch).toBe('p9999');
  });
});
import { describe, expect, it } from 'vitest';

import type { DocumentDefinition } from '@dt/document-schema';

import {
  buildDefaultListGridColumnSettingsRows,
  isDataColumnForSettings,
  presentationFromSettingsRows,
  type ListGridColumnSettingsRow,
} from '../list-grid-column-settings.js';

describe('list-grid-column-settings', () => {
  it('skips structural grid columns', () => {
    expect(isDataColumnForSettings({ type: 'checkbox', field: 'x' })).toBe(
      false,
    );
    expect(isDataColumnForSettings({ field: 'docNo' })).toBe(true);
    expect(
      isDataColumnForSettings({ field: 'dt:row-actions' }),
    ).toBe(false);
  });

  it('builds default rows from definition column order', () => {
    const definition = {
      list: {
        columns: [
          { key: 'docNo', label: 'No' },
          { key: 'status', label: 'Status' },
        ],
      },
    } as unknown as DocumentDefinition;
    expect(
      buildDefaultListGridColumnSettingsRows(definition, (c) => c.label),
    ).toEqual([
      {
        field: 'docNo',
        title: 'No',
        visible: true,
        width: null,
        fixed: '',
        align: 'left',
      },
      {
        field: 'status',
        title: 'Status',
        visible: true,
        width: null,
        fixed: '',
        align: 'left',
      },
    ]);
  });

  it('builds presentation map from rows', () => {
    const rows: ListGridColumnSettingsRow[] = [
      {
        field: 'docNo',
        title: 'No',
        visible: true,
        width: 120,
        fixed: 'left',
        align: 'center',
      },
    ];
    expect(presentationFromSettingsRows(rows)).toEqual({
      docNo: {
        visible: true,
        width: 120,
        fixed: 'left',
        align: 'center',
      },
    });
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { writeFile, book_append_sheet, book_new, aoa_to_sheet } = vi.hoisted(
  () => {
    const writeFile = vi.fn();
    const book_append_sheet = vi.fn();
    const book_new = vi.fn(() => ({}));
    const aoa_to_sheet = vi.fn(() => ({}));
    return { writeFile, book_append_sheet, book_new, aoa_to_sheet };
  },
);

vi.mock('xlsx', () => ({
  utils: {
    aoa_to_sheet,
    book_new,
    book_append_sheet,
  },
  writeFile,
}));

import { downloadListAsXlsx } from '../list-export.js';

describe('downloadListAsXlsx', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds a workbook and triggers xlsx download', () => {
    downloadListAsXlsx(
      'demo',
      ['No', 'Name'],
      [['1', 'A, quoted']],
      'Sheet A',
    );

    expect(aoa_to_sheet).toHaveBeenCalledWith([
      ['No', 'Name'],
      ['1', 'A, quoted'],
    ]);
    expect(book_new).toHaveBeenCalled();
    expect(book_append_sheet).toHaveBeenCalledWith(
      {},
      {},
      'Sheet A',
    );
    expect(writeFile).toHaveBeenCalledWith({}, 'demo.xlsx');
  });

  it('keeps an existing .xlsx extension on the filename', () => {
    downloadListAsXlsx('already.xlsx', ['H'], [[]]);

    expect(writeFile).toHaveBeenCalledWith({}, 'already.xlsx');
  });
});

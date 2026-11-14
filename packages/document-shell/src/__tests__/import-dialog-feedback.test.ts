import { describe, expect, it } from 'vitest';

import { resolveImportListOutcome } from '../import-dialog-feedback.js';

describe('resolveImportListOutcome', () => {
  it('respects explicit outcome', () => {
    expect(
      resolveImportListOutcome({ outcome: 'error', importedCount: 0 }),
    ).toBe('error');
  });

  it('defaults from importedCount', () => {
    expect(resolveImportListOutcome({ importedCount: 3 })).toBe('success');
    expect(resolveImportListOutcome({ importedCount: 0 })).toBe('warning');
  });
});
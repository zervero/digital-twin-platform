import type { ImportListFromFileOutcome, ImportListFromFileResult } from './ports.js';

export type ImportDialogFeedbackTone = ImportListFromFileOutcome;

export type ImportDialogFeedback = {
  tone: ImportDialogFeedbackTone;
  message: string;
};

export function resolveImportListOutcome(
  result: Pick<ImportListFromFileResult, 'outcome' | 'importedCount'>,
): ImportListFromFileOutcome {
  if (result.outcome) return result.outcome;
  return result.importedCount > 0 ? 'success' : 'warning';
}
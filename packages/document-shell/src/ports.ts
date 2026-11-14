import type {
  DocumentDefinition,
  DocumentListQuery,
  DocumentListResult,
  DocumentRecord,
  ListImportTemplateApi,
} from '@dt/document-schema';

export interface ImportTemplateDownload {
  readonly blob: Blob;
  readonly filename: string;
}

export interface ImportTemplateDownloadRequest {
  readonly definitionId: string;
  readonly definition: DocumentDefinition;
  readonly template: ListImportTemplateApi;
}

export interface ImportListFromFileRequest {
  readonly file: File;
  readonly definitionId: string;
  readonly definition: DocumentDefinition;
}

export type ImportListFromFileOutcome = 'success' | 'warning' | 'error';

/** Returned to shell for dialog feedback + list refresh (SPEC 0004 messageKey). */
export interface ImportListFromFileResult {
  readonly importedCount: number;
  /**
   * `success` closes the import dialog; `warning` / `error` keep it open.
   * Defaults to `success` when `importedCount > 0`, else `warning`.
   */
  readonly outcome?: ImportListFromFileOutcome;
  readonly messageKey?: string;
  readonly messageParams?: Record<string, string | number>;
  readonly message?: string;
}

/**
 * Data ports injected by the host (mock, BFF adapter, etc.).
 */
export interface DocumentDataPort {
  loadList(query: DocumentListQuery): Promise<DocumentListResult>;
  loadOne(id: string): Promise<DocumentRecord | null>;
  create(record: DocumentRecord): Promise<DocumentRecord>;
  update(id: string, record: DocumentRecord): Promise<DocumentRecord>;
  remove(ids: string[]): Promise<void>;
  audit?(ids: string[]): Promise<void>;
  listAttachments?(documentId: string): Promise<readonly { id: string; name: string }[]>;
  /** Stream or synthesize an import template when `list.import.template.kind === 'api'`. */
  downloadImportTemplate?(
    request: ImportTemplateDownloadRequest,
  ): Promise<ImportTemplateDownload>;
  /** Business import after user confirms a file in the list import dialog. */
  importListFromFile?(
    request: ImportListFromFileRequest,
  ): Promise<ImportListFromFileResult>;
}

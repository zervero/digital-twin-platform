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
}

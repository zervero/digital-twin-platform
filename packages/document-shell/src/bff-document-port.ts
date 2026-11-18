import type { DocumentListQuery, DocumentRecord } from '@dt/document-schema';

import type { DocumentDataPort } from './ports.js';

export type BffDocumentPortOptions = {
  /** BFF origin, e.g. `http://localhost:3001` or same-origin ``. */
  readonly bffBaseUrl: string;
  /** Document definition id registered with BFF (`sow-death`, …). */
  readonly definitionId: string;
  /**
   * Optional extra headers on every request (e.g. `X-Qlw-Authorization`
   * when bridging 企联网 JWT from the host).
   */
  readonly headers?: Readonly<Record<string, string>>;
  readonly fetchImpl?: typeof fetch;
};

function joinUrl(base: string, path: string): string {
  const trimmed = base.replace(/\/$/, '');
  if (!trimmed) return path;
  return `${trimmed}${path.startsWith('/') ? path : `/${path}`}`;
}

export function createBffDocumentPort(options: BffDocumentPortOptions): DocumentDataPort {
  const fetchImpl = options.fetchImpl ?? fetch;
  const listPath = `/api/documents/${encodeURIComponent(options.definitionId)}/list`;

  const port: DocumentDataPort = {
    async loadList(query: DocumentListQuery) {
      const params = new URLSearchParams();
      params.set('page', String(query.page));
      params.set('pageSize', String(query.pageSize));
      params.set('filters', JSON.stringify(query.filters ?? {}));
      const url = `${joinUrl(options.bffBaseUrl, listPath)}?${params.toString()}`;
      const res = await fetchImpl(url, {
        credentials: 'include',
        headers: { ...options.headers },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message ?? `List load failed (${res.status})`);
      }
      const payload = (await res.json()) as {
        items?: DocumentRecord[];
        total?: number;
      };
      return {
        items: Array.isArray(payload.items) ? payload.items : [],
        total: typeof payload.total === 'number' ? payload.total : 0,
      };
    },

    async loadOne(id: string) {
      const path = `/api/documents/${encodeURIComponent(options.definitionId)}/${encodeURIComponent(id)}`;
      const res = await fetchImpl(joinUrl(options.bffBaseUrl, path), {
        credentials: 'include',
        headers: { ...options.headers },
      });
      if (res.status === 404) return null;
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message ?? `Load failed (${res.status})`);
      }
      return (await res.json()) as DocumentRecord;
    },

    async create() {
      throw new Error('BFF document port: create not implemented for QLW yet');
    },
    async update() {
      throw new Error('BFF document port: update not implemented for QLW yet');
    },
    async remove() {
      throw new Error('BFF document port: remove not implemented for QLW yet');
    },
  };

  return port;
}
import { describe, expect, it, vi } from 'vitest';

import { createBffDocumentPort } from '../bff-document-port.js';

describe('createBffDocumentPort', () => {
  it('loadList calls BFF list endpoint with filters JSON', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [{ id: 'a', docNo: '1' }], total: 1 }),
    })) as unknown as typeof fetch;

    const port = createBffDocumentPort({
      bffBaseUrl: 'http://localhost:3001',
      definitionId: 'sow-death',
      headers: { 'X-Custom-Header': 'test' },
      fetchImpl,
    });

    const result = await port.loadList({
      page: 2,
      pageSize: 15,
      filters: { earTag: 'x' },
    });

    expect(result.total).toBe(1);
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(url).toContain('/api/documents/sow-death/list');
    expect(url).toContain('page=2');
    expect(url).toContain('pageSize=15');
    expect(url).toContain('filters=');
    expect(init.headers).toMatchObject({ 'X-Custom-Header': 'test' });
  });

  it('loadList sends platform Authorization when getAuthToken is set', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], total: 0 }),
    })) as unknown as typeof fetch;

    const port = createBffDocumentPort({
      bffBaseUrl: 'http://localhost:3001',
      definitionId: 'sow-death',
      getAuthToken: () => 'mock-abc',
      fetchImpl,
    });

    await port.loadList({ page: 1, pageSize: 20, filters: {} });

    const [, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(init.headers).toMatchObject({ Authorization: 'Bearer mock-abc' });
  });
});
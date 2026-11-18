import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readAppEnv } from '@dt/config';

import { MockAuthStore } from '../auth/mock-store.js';
import { documentsSowDeathRoutes } from '../routes/documents-sow-death.js';

async function loginViewer(store: MockAuthStore): Promise<string> {
  const { session } = await store.login({ email: 'viewer@example.com' });
  return session.token;
}

describe('GET /api/documents/sow-death/list', () => {
  let store: MockAuthStore;

  beforeEach(() => {
    store = new MockAuthStore();
    vi.stubEnv('QLW_BEARER_TOKEN', 'test-token');
    vi.stubEnv('QLW_BASE_URL', 'https://apiqlw.test.example');
  });

  it('returns 503 without QLW upstream base URL', async () => {
    const app = new Hono();
    app.route(
      '/api',
      documentsSowDeathRoutes({
        authStore: store,
        env: readAppEnv({
          NODE_ENV: 'development',
          QLW_BASE_URL: '',
        }),
      }),
    );
    const token = await loginViewer(store);
    const res = await app.request('/api/documents/sow-death/list?page=1&pageSize=10', {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.status).toBe(503);
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('QLW_CONFIG_MISSING');
  });

  it('returns 503 without QLW credentials', async () => {
    vi.stubEnv('QLW_BEARER_TOKEN', '');
    const app = new Hono();
    app.route(
      '/api',
      documentsSowDeathRoutes({
        authStore: store,
        env: readAppEnv({
          NODE_ENV: 'development',
          QLW_BASE_URL: 'https://apiqlw.test.example',
        }),
      }),
    );
    const token = await loginViewer(store);
    const res = await app.request('/api/documents/sow-death/list?page=1&pageSize=10', {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.status).toBe(503);
  });

  it('proxies QLW OData and returns document items', async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.includes('/$count')) {
        return new Response('2', { status: 200 });
      }
      return Response.json({
        value: [
          {
            NumericalOrderDetail: '1',
            NumericalOrder: '1',
            Number: '202601010001',
            DataDate: '2026-01-01T00:00:00Z',
            EarNumber: 'A1',
            DeathTypeName: '死亡',
            DeathReasonName: '疾病',
          },
        ],
      });
    });

    const app = new Hono();
    app.route(
      '/api',
      documentsSowDeathRoutes({
        authStore: store,
        env: readAppEnv({
          NODE_ENV: 'development',
          QLW_BASE_URL: 'https://apiqlw.test.example',
          QLW_BEARER_TOKEN: 'test-token',
        }),
        fetchImpl: fetchImpl as typeof fetch,
      }),
    );
    const token = await loginViewer(store);
    const res = await app.request('/api/documents/sow-death/list?page=1&pageSize=20', {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: { earTag: string }[]; total: number };
    expect(body.total).toBe(2);
    expect(body.items[0]?.earTag).toBe('A1');
    expect(fetchImpl.mock.calls.some(([u]) => String(u).includes('MsSowDeathExpand'))).toBe(
      true,
    );
  });
});
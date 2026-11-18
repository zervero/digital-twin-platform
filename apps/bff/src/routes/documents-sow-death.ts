/**
 * /api/documents/sow-death — proxies 企联网 MsSowDeathExpand OData (SPEC 0001).
 */

import { Hono } from 'hono';

import type { AppEnv } from '@dt/config';

import type { AuthStore } from '../auth/store.js';
import { requiresTenantScope } from '../middleware/requires-tenant.js';
import {
  buildMsSowDeathListUrls,
  documentListQueryToMsSowDeath,
  mapMsSowDeathRowToDocumentRecord,
  parseOdataCollectionBody,
  parseOdataCountBody,
} from '../qlw/sow-death-odata.js';
import { qlwProductionReadBaseUrl } from '../qlw/upstream.js';

export interface DocumentsSowDeathRouteOptions {
  readonly authStore: AuthStore;
  readonly env: AppEnv;
  readonly fetchImpl?: typeof fetch;
}

const QLW_CONFIG_MISSING_MESSAGE =
  'Set QLW_BASE_URL on the BFF (企联网 host only, e.g. https://apiqlw.t.nxin.com) per deployment environment.';

function resolveQlwAuthorization(headers: Headers): string | undefined {
  const fromClient = headers.get('x-qlw-authorization')?.trim();
  if (fromClient) return fromClient;
  const token = process.env['QLW_BEARER_TOKEN']?.trim();
  if (token) {
    return token.toLowerCase().startsWith('bearer ') ? token : `bearer ${token}`;
  }
  return undefined;
}

export function documentsSowDeathRoutes(opts: DocumentsSowDeathRouteOptions): Hono {
  const app = new Hono();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const productionReadBase = opts.env.qlwBaseUrl
    ? qlwProductionReadBaseUrl(opts.env.qlwBaseUrl)
    : undefined;

  app.get(
    '/documents/sow-death/list',
    requiresTenantScope(opts.authStore, 'device:read'),
    async (c) => {
      if (!productionReadBase) {
        return c.json({ code: 'QLW_CONFIG_MISSING', message: QLW_CONFIG_MISSING_MESSAGE }, 503);
      }
      const authorization = resolveQlwAuthorization(c.req.raw.headers);
      if (!authorization) {
        return c.json(
          {
            code: 'QLW_AUTH_MISSING',
            message:
              'Missing QLW credentials. Set QLW_BEARER_TOKEN on the BFF or send X-Qlw-Authorization from the client.',
          },
          503,
        );
      }

      const page = Math.max(1, Number(c.req.query('page') ?? '1') || 1);
      const pageSize = Math.min(
        100,
        Math.max(1, Number(c.req.query('pageSize') ?? '20') || 20),
      );
      let filters: Record<string, unknown> = {};
      const filtersRaw = c.req.query('filters');
      if (filtersRaw) {
        try {
          const parsed = JSON.parse(filtersRaw) as unknown;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            filters = parsed as Record<string, unknown>;
          }
        } catch {
          return c.json({ code: 'INVALID_FILTERS', message: 'filters must be JSON' }, 400);
        }
      }

      const { listUrl, countUrl, enterDate } = buildMsSowDeathListUrls(productionReadBase, {
        page,
        pageSize,
        filters,
      });

      const commonHeaders: Record<string, string> = {
        Accept: 'application/json',
        'Accept-Language': 'zh',
        Authorization: authorization,
        EnterDate: enterDate,
      };

      const [listRes, countRes] = await Promise.all([
        fetchImpl(listUrl, { headers: commonHeaders }),
        fetchImpl(countUrl, { headers: commonHeaders }),
      ]);

      if (!listRes.ok) {
        const detail = await listRes.text().catch(() => '');
        return c.json(
          {
            code: 'QLW_LIST_FAILED',
            message: `QLW list request failed (${listRes.status})`,
            detail: detail.slice(0, 500),
          },
          502,
        );
      }

      const listJson: unknown = await listRes.json();
      const rows = parseOdataCollectionBody(listJson);
      const items = rows.map(mapMsSowDeathRowToDocumentRecord);

      let total = items.length;
      if (countRes.ok) {
        const countText = await countRes.text();
        total = parseOdataCountBody(countText);
      }

      return c.json({
        items,
        total,
        meta: {
          source: 'qlw',
          entity: 'MsSowDeathExpand',
          page,
          pageSize,
          query: documentListQueryToMsSowDeath({ page, pageSize, filters }),
        },
      });
    },
  );

  app.get(
    '/documents/sow-death/:id',
    requiresTenantScope(opts.authStore, 'device:read'),
    async (c) => {
      if (!productionReadBase) {
        return c.json({ code: 'QLW_CONFIG_MISSING', message: QLW_CONFIG_MISSING_MESSAGE }, 503);
      }
      const authorization = resolveQlwAuthorization(c.req.raw.headers);
      if (!authorization) {
        return c.json({ code: 'QLW_AUTH_MISSING', message: 'Missing QLW credentials' }, 503);
      }

      const id = c.req.param('id');
      const filter = encodeURIComponent(`NumericalOrderDetail eq '${id.replace(/'/g, "''")}'`);
      const url = `${productionReadBase}/oq/MsSowDeathExpand?$filter=${filter}&$top=1`;
      const enterDate = new Date().toISOString().slice(0, 7);

      const res = await fetchImpl(url, {
        headers: {
          Accept: 'application/json',
          Authorization: authorization,
          EnterDate: enterDate,
        },
      });

      if (!res.ok) {
        return c.json({ code: 'QLW_LOAD_FAILED', message: `QLW load failed (${res.status})` }, 502);
      }

      const json: unknown = await res.json();
      const rows = parseOdataCollectionBody(json);
      const record = rows[0] ? mapMsSowDeathRowToDocumentRecord(rows[0]) : null;
      if (!record) return c.json({ code: 'NOT_FOUND', message: 'Document not found' }, 404);
      return c.json(record);
    },
  );

  return app;
}
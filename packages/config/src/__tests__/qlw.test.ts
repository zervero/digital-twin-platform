import { describe, expect, it } from 'vitest';

import { QLW_BASE_URL_BY_DEPLOYMENT, readQlwBaseUrl } from '../qlw.js';

describe('readQlwBaseUrl', () => {
  it('exports the official per-environment hosts', () => {
    expect(QLW_BASE_URL_BY_DEPLOYMENT).toEqual({
      test: 'https://apiqlw.t.nxin.com',
      staging: 'https://apiqlw.p.nxin.com',
      production: 'https://apiqlw.nxin.com',
    });
  });

  it('returns undefined for development without QLW_BASE_URL', () => {
    expect(readQlwBaseUrl({ DEPLOYMENT_ENVIRONMENT: 'development' })).toBeUndefined();
  });
});
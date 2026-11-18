/**
 * 企联网 (QLW) BFF integration — upstream hosts by deploy target.
 */

import type { DeploymentEnvironment } from './deployment-environment.js';
import { DEPLOYMENT_ENVIRONMENTS } from './deployment-environment.js';

/** Strips a trailing slash from an API base URL. */
export function normalizeApiBaseUrl(url: string): string {
  return url.replace(/\/$/, '');
}

/**
 * Official 企联网 API hosts (host only). Override any env with `QLW_BASE_URL`.
 * `development` is omitted — local dev must set `QLW_BASE_URL` or `DEPLOYMENT_ENVIRONMENT`.
 */
export const QLW_BASE_URL_BY_DEPLOYMENT: Readonly<
  Record<Exclude<DeploymentEnvironment, 'development'>, string>
> = {
  test: 'https://apiqlw.t.nxin.com',
  staging: 'https://apiqlw.p.nxin.com',
  production: 'https://apiqlw.nxin.com',
};

function isNonDevDeployment(value: string): value is keyof typeof QLW_BASE_URL_BY_DEPLOYMENT {
  return (DEPLOYMENT_ENVIRONMENTS as readonly string[]).includes(value) && value !== 'development';
}

/**
 * `QLW_BASE_URL` when set; else host from `DEPLOYMENT_ENVIRONMENT` (test / staging / production).
 */
export function readQlwBaseUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const raw = env['QLW_BASE_URL']?.trim();
  if (raw) return normalizeApiBaseUrl(raw);

  const deploy = env['DEPLOYMENT_ENVIRONMENT']?.trim();
  if (deploy && isNonDevDeployment(deploy)) {
    return QLW_BASE_URL_BY_DEPLOYMENT[deploy];
  }
  return undefined;
}
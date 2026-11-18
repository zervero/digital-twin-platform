import { normalizeApiBaseUrl } from '@dt/config';

/** 企联网 dbn production-read OData root (appended to `QLW_BASE_URL`). */
export const QLW_PRODUCTION_READ_PATH = '/z/dbn/production-read';

export function qlwProductionReadBaseUrl(qlwBaseUrl: string): string {
  return `${normalizeApiBaseUrl(qlwBaseUrl)}${QLW_PRODUCTION_READ_PATH}`;
}
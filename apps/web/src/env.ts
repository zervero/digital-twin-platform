/**
 * Web app environment.
 *
 * Vite injects `import.meta.env.VITE_*` at build time per `--mode`
 * (see `apps/web/.env.<mode>`). Use `readEnv()` at startup.
 *
 * V3.0: VITE_AUTH_MODE picks mock vs OIDC login chrome.
 */

export type AuthMode = 'mock' | 'oidc';

export const WEB_DEPLOYMENT_ENVIRONMENTS = [
  'development',
  'test',
  'staging',
  'production',
] as const;

export type DeploymentEnvironment = (typeof WEB_DEPLOYMENT_ENVIRONMENTS)[number];

export type DocumentDataSource = 'memory' | 'qlw';

export interface WebEnv {
  bffUrl: string;
  authMode: AuthMode;
  deploymentEnvironment: DeploymentEnvironment;
  documentDataSource: DocumentDataSource;
  /** When set, forwarded as `X-Qlw-Authorization` for BFF → 企联网 API calls. */
  qlwBearerToken: string;
}

function readEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  if (typeof raw === 'string' && (allowed as readonly string[]).includes(raw)) {
    return raw as T;
  }
  return fallback;
}

function readAuthMode(): AuthMode {
  const raw = import.meta.env.VITE_AUTH_MODE;
  if (raw === 'oidc') return 'oidc';
  return 'mock';
}

function deploymentFromViteMode(mode: string): DeploymentEnvironment {
  if (mode === 'staging') return 'staging';
  if (mode === 'test') return 'test';
  if (mode === 'production') return 'production';
  return 'development';
}

export function readEnv(): WebEnv {
  const env = import.meta.env;
  const modeFallback = deploymentFromViteMode(
    typeof env.MODE === 'string' ? env.MODE : 'development',
  );
  const deploymentEnvironment = readEnum(
    env.VITE_DEPLOYMENT_ENVIRONMENT,
    WEB_DEPLOYMENT_ENVIRONMENTS,
    modeFallback,
  );

  const explicitBff =
    typeof env.VITE_BFF_URL === 'string' ? env.VITE_BFF_URL.trim() : '';
  const bffUrl =
    explicitBff !== ''
      ? explicitBff
      : deploymentEnvironment === 'development'
        ? 'http://localhost:3001'
        : '';

  const documentDataSource = readEnum(
    env.VITE_DOCUMENT_DATA_SOURCE,
    ['memory', 'qlw'] as const,
    'memory',
  );
  const qlwBearerToken =
    typeof env.VITE_QLW_BEARER_TOKEN === 'string'
      ? env.VITE_QLW_BEARER_TOKEN.trim()
      : '';

  return {
    bffUrl,
    authMode: readAuthMode(),
    deploymentEnvironment,
    documentDataSource,
    qlwBearerToken,
  };
}
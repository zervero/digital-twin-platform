import { describe, expect, it, vi, afterEach } from 'vitest';

import { readEnv } from '../env.js';

describe('readEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('defaults to localhost BFF in development', () => {
    vi.stubEnv('MODE', 'development');
    vi.stubEnv('VITE_DEPLOYMENT_ENVIRONMENT', '');
    vi.stubEnv('VITE_BFF_URL', '');
    expect(readEnv().bffUrl).toBe('http://localhost:3001');
    expect(readEnv().deploymentEnvironment).toBe('development');
  });

  it('uses same-origin empty base for staged production builds', () => {
    vi.stubEnv('MODE', 'production');
    vi.stubEnv('VITE_DEPLOYMENT_ENVIRONMENT', 'production');
    vi.stubEnv('VITE_BFF_URL', '');
    expect(readEnv().bffUrl).toBe('');
    expect(readEnv().deploymentEnvironment).toBe('production');
  });

  it('honours explicit VITE_BFF_URL', () => {
    vi.stubEnv('VITE_BFF_URL', 'https://api.example.test');
    expect(readEnv().bffUrl).toBe('https://api.example.test');
  });
});
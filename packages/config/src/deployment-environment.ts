export const DEPLOYMENT_ENVIRONMENTS = [
  'development',
  'test',
  'staging',
  'production',
] as const;

export type DeploymentEnvironment = (typeof DEPLOYMENT_ENVIRONMENTS)[number];
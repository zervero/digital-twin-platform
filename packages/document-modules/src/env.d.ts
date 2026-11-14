/** Vite resolves bundled static imports (consumed by apps/web). */
declare module '*.xlsx?url' {
  const url: string;
  export default url;
}

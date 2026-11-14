import { defineConfig } from 'vitest/config';

/** Stub bundled `.xlsx` paths for Node tests (`import.meta.url` assets). */
function vitestXlsxAssetPlugin() {
  const mock = '/mock/import-template.xlsx';
  return {
    name: 'vitest-xlsx-asset',
    transform(code: string, id: string) {
      if (!id.includes('sow-death/import-template')) return;
      return {
        code: code.replace(
          /new URL\(\s*['"]\.\/templates\/[^'"]+['"]\s*,\s*import\.meta\.url\s*\)\.href/g,
          () => `(${JSON.stringify(mock)})`,
        ),
        map: null,
      };
    },
  };
}

export default defineConfig({
  plugins: [vitestXlsxAssetPlugin()],
  test: {
    environment: 'node',
  },
});

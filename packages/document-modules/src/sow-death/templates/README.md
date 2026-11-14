# Sow-death import templates (by locale)

Place one workbook per locale:

- `en/import-template.xlsx` — required fallback when the active locale has no file
- `zh-CN/import-template.xlsx` — Simplified Chinese headers

`import-template.ts` uses `new URL(…, import.meta.url)` (Vite asset). The web app
sets `assetsInclude: ['**/*.xlsx']` in `apps/web/vite.config.ts`.
(`kind: 'localeUrls'`). Shell picks the file for the active UI locale, else `en`.

Do not copy these files under `apps/web/public/`.

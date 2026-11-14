import type { ListImportTemplateLocaleUrls } from '@dt/document-schema';

const enTemplateHref = new URL(
  './templates/en/import-template.xlsx',
  import.meta.url,
).href;

const zhCnTemplateHref = new URL(
  './templates/zh-CN/import-template.xlsx',
  import.meta.url,
).href;

/** Bundled locale-specific import templates for sow-death. */
export const sowDeathImportTemplate: ListImportTemplateLocaleUrls = {
  kind: 'localeUrls',
  urls: {
    en: enTemplateHref,
    'zh-CN': zhCnTemplateHref,
  },
  fallbackLocale: 'en',
  downloadName: 'sow-death-import-template.xlsx',
};
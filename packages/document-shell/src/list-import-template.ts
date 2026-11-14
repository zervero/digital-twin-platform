import type {
  DocumentDefinition,
  ListImportTemplateSource,
} from '@dt/document-schema';
import { utils, write } from 'xlsx';

import type {
  DocumentDataPort,
  ImportTemplateDownload,
} from './ports.js';

export type DownloadListImportTemplateContext = {
  readonly definitionId: string;
  readonly definition: DocumentDefinition;
  readonly port: DocumentDataPort;
  /** Active UI locale (`en`, `zh-CN`, …). */
  readonly locale: string;
};

const DEFAULT_TEMPLATE_FALLBACK_LOCALE = 'en';

/** Pick a template URL for the active locale, then fall back to English. */
export function resolveImportTemplateLocaleHref(
  urls: Readonly<Record<string, string>>,
  locale: string,
  fallbackLocale = DEFAULT_TEMPLATE_FALLBACK_LOCALE,
): string {
  const normalized = locale.trim().replaceAll('_', '-');
  const base = normalized.split('-')[0] ?? normalized;
  const candidates = [
    normalized,
    normalized.startsWith('zh') ? 'zh-CN' : undefined,
    base,
    fallbackLocale,
  ].filter((key): key is string => Boolean(key));

  for (const key of candidates) {
    const href = urls[key];
    if (href) return href;
  }
  const fallback = urls[fallbackLocale];
  if (fallback) return fallback;
  const first = Object.values(urls)[0];
  if (!first) {
    throw new Error('list.import.template localeUrls has no entries');
  }
  return first;
}

export function resolveListImportTemplateSource(
  source: ListImportTemplateSource,
  locale: string,
): ListImportTemplateSource {
  if (source.kind !== 'localeUrls') return source;
  return {
    kind: 'url',
    href: resolveImportTemplateLocaleHref(
      source.urls,
      locale,
      source.fallbackLocale ?? DEFAULT_TEMPLATE_FALLBACK_LOCALE,
    ),
    downloadName: source.downloadName,
  };
}

export function buildImportTemplateBlobFromDefinition(
  definition: DocumentDefinition,
  columnTitles: readonly string[],
): Blob {
  const sheet = utils.aoa_to_sheet([columnTitles.slice()]);
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, sheet, 'Template');
  const buffer = write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function defaultImportTemplateFilename(
  definitionId: string,
  downloadName?: string,
): string {
  if (downloadName?.trim()) return downloadName.trim();
  return `${definitionId}-import-template.xlsx`;
}

function filenameFromContentDisposition(header: string | null): string | undefined {
  if (!header) return undefined;
  const star = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim());
    } catch {
      return star[1].trim();
    }
  }
  const plain = header.match(/filename="?([^";\n]+)"?/i);
  return plain?.[1]?.trim();
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.click();
  URL.revokeObjectURL(url);
}

async function fetchTemplateBlob(
  href: string,
  method: 'GET' | 'POST' = 'GET',
): Promise<{ blob: Blob; filename?: string }> {
  const response = await fetch(href, {
    method,
    credentials: 'include',
  });
  if (!response.ok) {
    throw new Error(`Template download failed (${response.status})`);
  }
  const blob = await response.blob();
  const filename = filenameFromContentDisposition(
    response.headers.get('Content-Disposition'),
  );
  return { blob, filename };
}

export async function downloadListImportTemplate(
  source: ListImportTemplateSource,
  ctx: DownloadListImportTemplateContext,
): Promise<void> {
  const resolved = resolveListImportTemplateSource(source, ctx.locale);
  const fallbackName = defaultImportTemplateFilename(
    ctx.definitionId,
    'downloadName' in resolved ? resolved.downloadName : undefined,
  );

  if (resolved.kind === 'api') {
    let payload: ImportTemplateDownload;
    if (ctx.port.downloadImportTemplate) {
      payload = await ctx.port.downloadImportTemplate({
        definitionId: ctx.definitionId,
        definition: ctx.definition,
        template: resolved,
      });
    } else {
      const href =
        typeof window !== 'undefined'
          ? new URL(resolved.path, window.location.origin).href
          : resolved.path;
      const fetched = await fetchTemplateBlob(href, resolved.method ?? 'GET');
      payload = {
        blob: fetched.blob,
        filename:
          resolved.downloadName ?? fetched.filename ?? fallbackName,
      };
    }
    triggerBlobDownload(payload.blob, payload.filename);
    return;
  }

  if (resolved.kind !== 'url') {
    throw new Error(`Unsupported import template kind: ${(resolved as { kind: string }).kind}`);
  }
  const fetched = await fetchTemplateBlob(resolved.href, 'GET');
  triggerBlobDownload(
    fetched.blob,
    resolved.downloadName ?? fetched.filename ?? fallbackName,
  );
}

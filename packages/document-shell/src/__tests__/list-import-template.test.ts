import { describe, expect, it, vi } from 'vitest';

import type { DocumentDefinition } from '@dt/document-schema';

import {
  buildImportTemplateBlobFromDefinition,
  defaultImportTemplateFilename,
  downloadListImportTemplate,
  resolveImportTemplateLocaleHref,
  resolveListImportTemplateSource,
} from '../list-import-template.js';
import type { DocumentDataPort } from '../ports.js';

const miniDefinition = {
  id: 'demo',
  title: 'Demo',
  list: {
    columns: [
      { key: 'docNo', label: 'No' },
      { key: 'name', label: 'Name' },
    ],
  },
} as unknown as DocumentDefinition;

describe('list-import-template', () => {
  it('builds an xlsx blob with a header row', () => {
    const blob = buildImportTemplateBlobFromDefinition(miniDefinition, [
      'No',
      'Name',
    ]);
    expect(blob.type).toContain('spreadsheetml');
    expect(blob.size).toBeGreaterThan(100);
  });

  it('resolves localeUrls with English fallback', () => {
    const urls = { en: '/en.xlsx', 'zh-CN': '/zh.xlsx' };
    expect(resolveImportTemplateLocaleHref(urls, 'zh-CN')).toBe('/zh.xlsx');
    expect(resolveImportTemplateLocaleHref(urls, 'fr')).toBe('/en.xlsx');
    expect(
      resolveListImportTemplateSource(
        { kind: 'localeUrls', urls, fallbackLocale: 'en' },
        'fr',
      ),
    ).toEqual({ kind: 'url', href: '/en.xlsx' });
  });

  it('defaults download filename from definition id', () => {
    expect(defaultImportTemplateFilename('sow-death')).toBe(
      'sow-death-import-template.xlsx',
    );
    expect(defaultImportTemplateFilename('x', 'custom.xlsx')).toBe(
      'custom.xlsx',
    );
  });

  it('uses port for api templates', async () => {
    const download = vi.fn(async () => ({
      blob: new Blob(['x'], { type: 'application/octet-stream' }),
      filename: 'from-port.xlsx',
    }));
    const port = {
      downloadImportTemplate: download,
    } as unknown as DocumentDataPort;
    const click = vi.fn();
    const anchor = { click } as unknown as HTMLAnchorElement;
    vi.spyOn(document, 'createElement').mockReturnValue(anchor);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    await downloadListImportTemplate(
      {
        kind: 'api',
        path: '/documents/demo/import-template',
        method: 'GET',
      },
      {
        definitionId: 'demo',
        definition: miniDefinition,
        port,
        locale: 'en',
      },
    );

    expect(download).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
  });
});

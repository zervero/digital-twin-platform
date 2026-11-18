import type { DocumentDataPort } from '@dt/document-shell/runtime';
import {
  createMemoryDocumentPort,
  registerDocument,
} from '@dt/document-shell/runtime';

import { sowDeathDefinition } from './definition.js';
import { importSowDeathListFromFile } from './import-list.js';
import { sowDeathSeed } from './seed.js';

export type SowDeathRegisterOptions = {
  readonly port?: DocumentDataPort;
};

/** Registers sow-death with memory port by default (QLW via BFF port override). */
export function registerSowDeath(options?: SowDeathRegisterOptions): void {
  const memoryPort = createMemoryDocumentPort(sowDeathSeed, {
    importListFromFile: importSowDeathListFromFile,
  });
  const port = options?.port ?? memoryPort;
  const withImport: DocumentDataPort =
    port === memoryPort
      ? memoryPort
      : {
          ...port,
          importListFromFile: memoryPort.importListFromFile?.bind(memoryPort),
          downloadImportTemplate: memoryPort.downloadImportTemplate?.bind(memoryPort),
        };
  registerDocument({
    definition: sowDeathDefinition,
    port: withImport,
  });
}

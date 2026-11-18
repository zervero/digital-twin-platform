/**
 * Built-in document module catalog.
 *
 * Adding a单据: create `src/<type-id>/` (definition + seed + register),
 * then append its registrar here. This file is the only shared hotspot.
 */
import type { DocumentDataPort } from '@dt/document-shell/runtime';

import { registerSowBreeding } from './sow-breeding/index.js';
import { registerSowDeath } from './sow-death/index.js';

export type DocumentModulesRegisterOptions = {
  /** Per-module data port overrides keyed by definition id. */
  readonly ports?: Partial<Record<string, DocumentDataPort>>;
};

/** Registers every catalogued document module once. */
export function registerAllDocumentModules(options?: DocumentModulesRegisterOptions): void {
  registerSowDeath(
    options?.ports?.['sow-death'] ? { port: options.ports['sow-death'] } : undefined,
  );
  registerSowBreeding();
}

import type { ColumnDefinition, DocumentDefinition } from '@dt/document-schema';

export const LIST_GRID_SETTINGS_SKIP_FIELDS = new Set(['dt:row-actions']);

export type ColumnAlign = 'left' | 'center' | 'right';
export type ColumnFixed = '' | 'left' | 'right';

export type ListGridColumnSettingsRow = {
  field: string;
  title: string;
  visible: boolean;
  /** Empty / null = leave width automatic. */
  width: number | null;
  fixed: ColumnFixed;
  align: ColumnAlign;
};

type VxeColumnLike = {
  type?: string | null;
  field?: string;
  title?: string;
  visible?: boolean;
  width?: number | string;
  resizeWidth?: number | string;
  minWidth?: number | string;
  fixed?: boolean | 'left' | 'right' | null;
  align?: ColumnAlign;
};

export type ListGridColumnSettingsGrid = {
  getFullColumns: () => VxeColumnLike[];
  getColumnByField?: (field: string) => VxeColumnLike | null;
  showColumn: (field: string) => Promise<void>;
  hideColumn: (field: string) => Promise<void>;
  setColumnWidth: (
    field: string,
    width: number | string,
  ) => Promise<{ status: boolean }>;
  setColumnFixed: (field: string, fixed: 'left' | 'right') => Promise<void>;
  clearColumnFixed: (field: string) => Promise<void>;
  refreshColumn: (resiveOrder?: boolean) => Promise<void>;
  resetCustom?: (
    options?:
      | boolean
      | {
          visible?: boolean;
          resizable?: boolean;
          fixed?: boolean;
          order?: boolean;
        },
  ) => Promise<void>;
  recalculate?: () => void | Promise<void>;
};

export type ColumnPresentation = Record<
  string,
  {
    visible?: boolean;
    width?: number;
    fixed?: ColumnFixed;
    align?: ColumnAlign;
  }
>;

export function isDataColumnForSettings(col: VxeColumnLike): col is VxeColumnLike & {
  field: string;
} {
  if (!col.field || LIST_GRID_SETTINGS_SKIP_FIELDS.has(col.field)) {
    return false;
  }
  if (col.type === 'checkbox' || col.type === 'seq') {
    return false;
  }
  return true;
}

export function snapshotListGridColumnSettings(
  grid: ListGridColumnSettingsGrid,
  definition: DocumentDefinition,
  columnOrder: readonly string[],
  resolveTitle: (col: ColumnDefinition) => string,
): ListGridColumnSettingsRow[] {
  const full = grid.getFullColumns().filter(isDataColumnForSettings);
  const byField = new Map(definition.list.columns.map((c) => [c.key, c]));
  const orderIndex = new Map(columnOrder.map((key, index) => [key, index]));

  const rows: ListGridColumnSettingsRow[] = full.map((vc) => {
    const field = vc.field;
    const defCol = byField.get(field);
    const rawWidth = vc.resizeWidth ?? vc.width;
    const widthNum =
      rawWidth != null && rawWidth !== ''
        ? Number.parseInt(String(rawWidth), 10)
        : NaN;

    let fixed: ColumnFixed = '';
    if (vc.fixed === 'right') fixed = 'right';
    else if (vc.fixed === 'left' || vc.fixed === true) fixed = 'left';

    return {
      field,
      title: defCol ? resolveTitle(defCol) : String(vc.title ?? field),
      visible: vc.visible !== false,
      width: Number.isFinite(widthNum) && widthNum > 0 ? widthNum : null,
      fixed,
      align: vc.align ?? 'left',
    };
  });

  rows.sort((a, b) => {
    const ia = orderIndex.get(a.field) ?? 999;
    const ib = orderIndex.get(b.field) ?? 999;
    return ia - ib;
  });

  return rows;
}

export function cloneSettingsRows(
  rows: ListGridColumnSettingsRow[],
): ListGridColumnSettingsRow[] {
  return rows.map((row) => ({ ...row }));
}

/** Schema default column settings (dialog restore / initial commit). */
export function buildDefaultListGridColumnSettingsRows(
  definition: DocumentDefinition,
  resolveTitle: (col: ColumnDefinition) => string,
): ListGridColumnSettingsRow[] {
  return definition.list.columns.map((col) => ({
    field: col.key,
    title: resolveTitle(col),
    visible: true,
    width: null,
    fixed: '',
    align: 'left',
  }));
}

export function presentationFromSettingsRows(
  rows: ListGridColumnSettingsRow[],
): ColumnPresentation {
  const next: ColumnPresentation = {};
  for (const row of rows) {
    next[row.field] = {
      visible: row.visible,
      width: row.width ?? undefined,
      fixed: row.fixed,
      align: row.align,
    };
  }
  return next;
}

export async function applyListGridColumnSettings(
  grid: ListGridColumnSettingsGrid,
  rows: ListGridColumnSettingsRow[],
): Promise<ColumnPresentation> {
  for (const row of rows) {
    if (row.visible) {
      await grid.showColumn(row.field);
    } else {
      await grid.hideColumn(row.field);
    }

    const col = grid.getColumnByField?.(row.field);
    if (col) {
      col.align = row.align;
    }

    if (row.width != null && row.width > 0) {
      await grid.setColumnWidth(row.field, row.width);
    }

    if (row.fixed === 'left') {
      await grid.setColumnFixed(row.field, 'left');
    } else if (row.fixed === 'right') {
      await grid.setColumnFixed(row.field, 'right');
    } else {
      await grid.clearColumnFixed(row.field);
    }
  }

  await grid.refreshColumn(true);
  await grid.recalculate?.();

  return presentationFromSettingsRows(rows);
}

export async function resetListGridColumnSettings(
  grid: ListGridColumnSettingsGrid,
  definition: DocumentDefinition,
): Promise<{ columnOrder: string[]; presentation: ColumnPresentation }> {
  if (grid.resetCustom) {
    await grid.resetCustom(true);
  }
  for (const col of definition.list.columns) {
    await grid.showColumn(col.key);
    await grid.clearColumnFixed(col.key);
    const vc = grid.getColumnByField?.(col.key);
    if (vc) {
      vc.align = 'left';
    }
  }
  await grid.refreshColumn(true);
  await grid.recalculate?.();
  const columnOrder = definition.list.columns.map((c) => c.key);
  return { columnOrder, presentation: {} };
}

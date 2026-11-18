/**
 * 企联网母猪死亡列表 OData（MsSowDeathExpand）— SPEC 0001 参考实现。
 * Reference: zlw `getListCustomDataSource` → production-read `/oq/MsSowDeathExpand`.
 * Upstream host: `QLW_BASE_URL` + `/z/dbn/production-read` (see `qlw/upstream.ts`).
 */

const LIST_PATH = '/oq/MsSowDeathExpand';

export type MsSowDeathOdataRow = Record<string, unknown>;

export interface MsSowDeathListQuery {
  readonly page: number;
  readonly pageSize: number;
  readonly filters: Readonly<Record<string, unknown>>;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** OData `DataDate` filter uses local calendar day boundaries (企联网 list/search). */
export function toOdataDayStart(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate.slice(0, 10);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T00:00:00Z`;
}

export function toOdataDayEndExclusive(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) {
    const base = isoOrDate.slice(0, 10);
    const end = new Date(`${base}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    return end.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return `${next.getFullYear()}-${pad2(next.getMonth() + 1)}-${pad2(next.getDate())}T00:00:00Z`;
}

function escapeOdataString(value: string): string {
  return value.replace(/'/g, "''");
}

/** Maps document list filters to a single OData `$filter` expression. */
export function buildMsSowDeathOdataFilter(
  filters: Readonly<Record<string, unknown>>,
): string | undefined {
  const parts: string[] = [];

  const deathRange = filters.deathDate;
  if (Array.isArray(deathRange)) {
    const [from, to] = deathRange as [string?, string?];
    if (from && to) {
      parts.push(
        `((DataDate ge ${toOdataDayStart(from)}) and (DataDate lt ${toOdataDayEndExclusive(to)}))`,
      );
    } else if (from) {
      parts.push(`(DataDate ge ${toOdataDayStart(from)})`);
    } else if (to) {
      parts.push(`(DataDate lt ${toOdataDayEndExclusive(to)})`);
    }
  }

  const earTag = filters.earTag;
  if (typeof earTag === 'string' && earTag.trim() !== '') {
    parts.push(`contains(EarNumber,'${escapeOdataString(earTag.trim())}')`);
  }

  const createdBy = filters.createdBy;
  if (typeof createdBy === 'string' && createdBy.trim() !== '') {
    parts.push(`contains(CreateOwnerName,'${escapeOdataString(createdBy.trim())}')`);
  }

  if (parts.length === 0) return undefined;
  if (parts.length === 1) return parts[0];
  return `(${parts.join(' and ')})`;
}

export function buildMsSowDeathListUrls(
  baseUrl: string,
  query: MsSowDeathListQuery,
): { listUrl: string; countUrl: string; enterDate: string } {
  const filter = buildMsSowDeathOdataFilter(query.filters);
  const skip = Math.max(0, (query.page - 1) * query.pageSize);
  const order =
    '$orderby=NumericalOrder%20desc,NumericalOrderDetail,DataDate%20desc';

  const listParams = new URLSearchParams();
  listParams.set('$top', String(query.pageSize));
  listParams.set('$skip', String(skip));
  listParams.set('$count', 'false');
  if (filter) listParams.set('$filter', filter);
  const listUrl = `${baseUrl.replace(/\/$/, '')}${LIST_PATH}?${order}&${listParams.toString()}`;

  const countParams = new URLSearchParams();
  countParams.set('$count', 'false');
  if (filter) countParams.set('$filter', filter);
  const countUrl = `${baseUrl.replace(/\/$/, '')}${LIST_PATH}/$count?${countParams.toString()}`;

  const enterDate = resolveEnterDateHeader(query.filters);

  return { listUrl, countUrl, enterDate };
}

function resolveEnterDateHeader(filters: Readonly<Record<string, unknown>>): string {
  const deathRange = filters.deathDate;
  if (Array.isArray(deathRange)) {
    const [from] = deathRange as [string?, string?];
    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) {
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
      }
    }
  }
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function parseOdataCollectionBody(body: unknown): MsSowDeathOdataRow[] {
  if (!body || typeof body !== 'object') return [];
  const record = body as Record<string, unknown>;
  if (Array.isArray(record.value)) return record.value as MsSowDeathOdataRow[];
  const d = record.d as Record<string, unknown> | undefined;
  if (d && Array.isArray(d.results)) return d.results as MsSowDeathOdataRow[];
  return [];
}

export function parseOdataCountBody(bodyText: string): number {
  const trimmed = bodyText.trim();
  const asNum = Number(trimmed);
  if (!Number.isNaN(asNum)) return asNum;
  try {
    const json = JSON.parse(trimmed) as Record<string, unknown>;
    if (typeof json['@odata.count'] === 'number') return json['@odata.count'];
    const d = json.d as Record<string, unknown> | undefined;
    if (d && typeof d.__count === 'number') return d.__count;
  } catch {
    /* ignore */
  }
  return 0;
}

function formatDisplayDate(value: unknown): string {
  if (value == null || value === '') return '';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateTime(value: unknown): string {
  if (value == null || value === '') return '';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function pickDisplay(
  row: MsSowDeathOdataRow,
  displayKeys: readonly string[],
  idKey: string,
): string {
  for (const key of displayKeys) {
    const v = row[key];
    if (v != null && String(v).trim() !== '') return String(v);
  }
  const idVal = row[idKey];
  return idVal != null ? String(idVal) : '';
}

/** Shell `DocumentRecord`-shaped row (ERP list pattern). */
export function mapMsSowDeathRowToDocumentRecord(
  row: MsSowDeathOdataRow,
): Record<string, unknown> {
  const numericalOrder = row.NumericalOrder != null ? String(row.NumericalOrder) : '';
  const detail =
    row.NumericalOrderDetail != null ? String(row.NumericalOrderDetail) : numericalOrder;
  const id = detail || numericalOrder || `row-${cryptoRandomFallback()}`;

  const deathType = pickDisplay(row, ['DeathTypeName', 'DeathType'], 'DeathTypeId');
  const deathReason = pickDisplay(
    row,
    ['DeathReasonName', 'DeathReason', 'ReminName'],
    'DeathReasonId',
  );
  const pigStatus = pickDisplay(row, ['LastStateName', 'PigStateName'], 'LastState');
  const audited = Boolean(row.AuditName ?? row.CheckedById ?? row.CheckedDate);

  const line = {
    batch: row.BatchName != null ? String(row.BatchName) : '',
    earTag: row.EarNumber != null ? String(row.EarNumber) : '',
    individualNo: row.Code != null ? String(row.Code) : '',
    building: row.PigHouseUnitName != null ? String(row.PigHouseUnitName) : '',
    unit: row.FlatName != null ? String(row.FlatName) : '',
    pigStatus,
    eventDate: formatDisplayDate(row.LastDate),
    deathType,
    deathReason,
    weightKg: Number(row.PigTotalWeight ?? 0),
    productionGroup:
      row.ProductGroupNameOut != null ? String(row.ProductGroupNameOut) : '',
  };

  return {
    id,
    docNo: row.Number != null ? String(row.Number) : '',
    deathDate: formatDisplayDate(row.DataDate),
    batch: line.batch,
    earTag: line.earTag,
    individualNo: line.individualNo,
    building: line.building,
    unit: line.unit,
    pen: row.PigField != null ? String(row.PigField) : '',
    pigStatus: line.pigStatus,
    eventDate: line.eventDate,
    deathType: line.deathType,
    deathReason: line.deathReason,
    weightKg: line.weightKg,
    productionGroup: line.productionGroup,
    createdBy: row.CreateOwnerName != null ? String(row.CreateOwnerName) : '',
    createdAt: formatDateTime(row.CreatedDate),
    updatedBy: row.OwnerName != null ? String(row.OwnerName) : '',
    updatedAt: formatDateTime(row.ModifiedDate),
    auditedBy: row.AuditName != null ? String(row.AuditName) : '',
    auditedAt: formatDateTime(row.CheckedDate),
    audited,
    remark: '',
    lines: [{ ...line }],
  };
}

function cryptoRandomFallback(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function documentListQueryToMsSowDeath(query: {
  page: number;
  pageSize: number;
  filters: Readonly<Record<string, unknown>>;
}): MsSowDeathListQuery {
  return {
    page: query.page,
    pageSize: query.pageSize,
    filters: query.filters,
  };
}
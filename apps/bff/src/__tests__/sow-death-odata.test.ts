import { describe, expect, it } from 'vitest';

import {
  buildMsSowDeathListUrls,
  buildMsSowDeathOdataFilter,
  mapMsSowDeathRowToDocumentRecord,
  parseOdataCollectionBody,
  parseOdataCountBody,
} from '../qlw/sow-death-odata.js';

describe('buildMsSowDeathOdataFilter', () => {
  it('maps deathDate range to DataDate OData filter', () => {
    const filter = buildMsSowDeathOdataFilter({
      deathDate: ['2026-11-01', '2026-11-18'],
    });
    expect(filter).toContain('DataDate ge 2026-11-01T00:00:00Z');
    expect(filter).toContain('DataDate lt 2026-11-19T00:00:00Z');
  });

  it('supports earTag contains', () => {
    expect(buildMsSowDeathOdataFilter({ earTag: "O'Hara" })).toBe(
      "contains(EarNumber,'O''Hara')",
    );
  });
});

describe('buildMsSowDeathListUrls', () => {
  it('matches企联网 query list + count URLs', () => {
    const base = 'https://apiqlw.t.nxin.com/z/dbn/production-read';
    const { listUrl, countUrl } = buildMsSowDeathListUrls(base, {
      page: 1,
      pageSize: 20,
      filters: {},
    });
    expect(listUrl).toContain('/oq/MsSowDeathExpand?');
    expect(listUrl).toContain('%24top=20');
    expect(listUrl).toContain('%24skip=0');
    expect(listUrl).toContain('NumericalOrder%20desc');
    expect(countUrl).toContain('/oq/MsSowDeathExpand/$count');
  });
});

describe('mapMsSowDeathRowToDocumentRecord', () => {
  it('maps OData fields to document list columns', () => {
    const record = mapMsSowDeathRowToDocumentRecord({
      NumericalOrder: '2308311419470000153',
      NumericalOrderDetail: '2308311419470000154',
      Number: '202607050001',
      DataDate: '2026-07-05T00:00:00Z',
      BatchName: '待配-批次1',
      EarNumber: '210501',
      Code: 'CRZCDM221210501',
      PigHouseUnitName: '2妊娠舍',
      PigField: '空胎',
      LastStateName: '空胎',
      LastDate: '2025-10-27T00:00:00Z',
      DeathTypeName: '死亡',
      DeathReasonName: '中毒',
      PigTotalWeight: 11,
      CreateOwnerName: '齐耀三',
      CreatedDate: '2026-07-06T13:36:34Z',
      OwnerName: '齐耀三',
      ModifiedDate: '2026-07-06T13:36:34Z',
      AuditName: '齐耀三',
      CheckedDate: '2026-07-06T13:36:37Z',
    });
    expect(record.id).toBe('2308311419470000154');
    expect(record.docNo).toBe('202607050001');
    expect(record.deathDate).toBe('2026-07-05');
    expect(record.earTag).toBe('210501');
    expect(record.deathType).toBe('死亡');
    expect(record.deathReason).toBe('中毒');
    expect(record.weightKg).toBe(11);
    expect(record.audited).toBe(true);
  });
});

describe('parseOdataCollectionBody', () => {
  it('reads OData v4 value array', () => {
    const rows = parseOdataCollectionBody({ value: [{ Number: '1' }] });
    expect(rows).toHaveLength(1);
  });

  it('reads OData v3 d.results', () => {
    const rows = parseOdataCollectionBody({ d: { results: [{ Number: '2' }] } });
    expect(rows[0]?.Number).toBe('2');
  });
});

describe('parseOdataCountBody', () => {
  it('parses plain text count', () => {
    expect(parseOdataCountBody('42')).toBe(42);
  });
});
import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.module.js';

export type LeadtimeRange = '7hari' | '30hari' | 'kuartal';
export type EcoSeverity = 'KRITIS' | 'PERINGATAN' | 'RINGAN';
export type EcoCategoryKey = 'pengereman' | 'overspeed' | 'akselerasi' | 'tikungan';

export interface LeadtimePoint {
  label: string;
  ontime: number;
  delay: number;
  trips: number;
}

export interface EcoBreakdownItem {
  key: EcoCategoryKey;
  label: string;
  count: number;
}

export interface EcoTrendPoint {
  date: string;
  label: string;
  total: number;
  overspeed: number;
  pengereman: number;
  akselerasi: number;
  tikungan: number;
}

export interface EcoDriverRank {
  driver: string;
  plate: string;
  violations: number;
  kritis: number;
  score: number;
}

export interface EcoMapPoint {
  lat: number;
  lng: number;
  category: EcoCategoryKey;
  severity: EcoSeverity;
  driver: string;
  plate: string;
  location: string;
  detail: string;
  time: string;
}

export interface EcoViolationItem {
  id: string;
  category: EcoCategoryKey;
  typeLabel: string;
  driver: string;
  plate: string;
  location: string;
  detail: string;
  time: string;
  severity: EcoSeverity;
  scoreDelta: number;
}

const ONTIME_VALUES = `('OnTime', 'Advance', 'On Time')`;
const EVALUASI = `l.status_info->>'Evaluasi Kedatangan CC'`;

// Tabel leadtimes memakai status evaluasi di JSON status_info:
// 'OnTime'/'Advance' (datang awal dihitung ontime) vs 'Delay'.
const LEADTIME_COUNTS = `
  count(*) FILTER (WHERE ${EVALUASI} IN ${ONTIME_VALUES})::int AS ontime_count,
  count(*) FILTER (WHERE ${EVALUASI} = 'Delay')::int AS delay_count,
  count(*) FILTER (WHERE ${EVALUASI} IS NOT NULL)::int AS trips
`;

// Kolom "Tanggal" eco_driving_violations berformat teks campuran
// ('06 Okt 2026' dan '01-Apr-26'); di-parse manual agar bebas locale server.
const ECO_MONTH_CASE = (expr: string) => `
  CASE ${expr}
    WHEN 'Jan' THEN 1 WHEN 'Feb' THEN 2 WHEN 'Mar' THEN 3 WHEN 'Apr' THEN 4
    WHEN 'Mei' THEN 5 WHEN 'May' THEN 5 WHEN 'Jun' THEN 6 WHEN 'Jul' THEN 7
    WHEN 'Agu' THEN 8 WHEN 'Aug' THEN 8 WHEN 'Sep' THEN 9
    WHEN 'Okt' THEN 10 WHEN 'Oct' THEN 10 WHEN 'Nov' THEN 11
    WHEN 'Des' THEN 12 WHEN 'Dec' THEN 12
  END`;

const ECO_PARSED_CTE = `
  parsed AS (
    SELECT
      v.id,
      v.driver_id,
      coalesce(v."Latitude", '') AS lat_raw,
      coalesce(v."Longitude", '') AS lng_raw,
      v."Plat Nomor" AS plate,
      v."Pengemudi" AS driver,
      v."Jenis Peringatan" AS jenis,
      coalesce(nullif(v."Tingkat Urgensi", ''), '-') AS urgensi,
      coalesce(v."Detail", '') AS detail,
      coalesce(v."Lokasi", '') AS lokasi,
      coalesce(v."Waktu", '') AS waktu,
      coalesce(v."Customer", '') AS customer,
      coalesce(v."Area", '') AS area,
      CASE
        WHEN v."Tanggal" ~ '^[0-9]{2}-[A-Za-z]{3}-[0-9]{2}$' THEN
          CASE WHEN mon1 IS NULL THEN NULL
            ELSE make_date(2000 + split_part(v."Tanggal", '-', 3)::int, mon1, split_part(v."Tanggal", '-', 1)::int) END
        WHEN v."Tanggal" ~ '^[0-9]{1,2} [A-Za-z]{3} [0-9]{4}$' THEN
          CASE WHEN mon2 IS NULL THEN NULL
            ELSE make_date(split_part(v."Tanggal", ' ', 3)::int, mon2, split_part(v."Tanggal", ' ', 1)::int) END
        ELSE NULL
      END AS d
    FROM eco_driving_violations v
    CROSS JOIN LATERAL (SELECT ${ECO_MONTH_CASE(`split_part(v."Tanggal", '-', 2)`)} AS mon1) m1
    CROSS JOIN LATERAL (SELECT ${ECO_MONTH_CASE(`split_part(v."Tanggal", ' ', 2)`)} AS mon2) m2
  )`;

export const ECO_CATEGORY_BY_JENIS: Record<string, EcoCategoryKey> = {
  'Perlambatan Mendadak': 'pengereman',
  'Kecepatan Melebihi Batas Aman': 'overspeed',
  'Akselerasi Mendadak': 'akselerasi',
  'Tikungan Tajam': 'tikungan',
};

export const ECO_JENIS_BY_CATEGORY: Record<EcoCategoryKey, string> = {
  pengereman: 'Perlambatan Mendadak',
  overspeed: 'Kecepatan Melebihi Batas Aman',
  akselerasi: 'Akselerasi Mendadak',
  tikungan: 'Tikungan Tajam',
};

/** Ekspresi severity SQL atas kolom parsed (jenis, urgensi, detail). */
const ECO_SEVERITY_EXPR = `
  CASE
    WHEN urgensi = 'Penting' THEN 'KRITIS'
    WHEN jenis = 'Kecepatan Melebihi Batas Aman' AND detail ~ '^[0-9]+(\\.[0-9]+)?$' AND detail::numeric >= 90 THEN 'KRITIS'
    WHEN jenis = 'Kecepatan Melebihi Batas Aman' AND detail ~ '^[0-9]+(\\.[0-9]+)?$' AND detail::numeric >= 75 THEN 'PERINGATAN'
    WHEN jenis = 'Kecepatan Melebihi Batas Aman' AND detail ~ '^[0-9]+(\\.[0-9]+)?$' THEN 'RINGAN'
    ELSE 'PERINGATAN'
  END`;

export function ecoCategoryKey(jenis: string): EcoCategoryKey {
  return ECO_CATEGORY_BY_JENIS[jenis] ?? 'akselerasi';
}

export function ecoSeverity(jenis: string, urgensi: string, detail: string): EcoSeverity {
  if (urgensi === 'Penting') return 'KRITIS';
  if (jenis === 'Kecepatan Melebihi Batas Aman') {
    const speed = Number(detail);
    if (Number.isFinite(speed)) {
      if (speed >= 90) return 'KRITIS';
      if (speed < 75) return 'RINGAN';
    }
  }
  return 'PERINGATAN';
}

const ECO_SCORE_BASE: Record<EcoCategoryKey, number> = {
  pengereman: 2,
  overspeed: 3,
  akselerasi: 1,
  tikungan: 2,
};

export function ecoScoreDelta(category: EcoCategoryKey, severity: EcoSeverity): number {
  const base = ECO_SCORE_BASE[category] ?? 1;
  return -(base + (severity === 'KRITIS' ? 1 : 0));
}

const MONTH_ABBR_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WEEKDAY_ABBR_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/** Normalisasi nilai tanggal dari driver pg (string 'YYYY-MM-DD' atau Date) ke komponen UTC. */
function dateParts(value: unknown): { year: number; month: number; day: number; weekday: number } {
  if (value instanceof Date) {
    return {
      year: value.getUTCFullYear(),
      month: value.getUTCMonth() + 1,
      day: value.getUTCDate(),
      weekday: value.getUTCDay(),
    };
  }
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, month, day, weekday };
}

export function formatDayLabel(value: unknown): string {
  const p = dateParts(value);
  return `${WEEKDAY_ABBR_ID[p.weekday]}, ${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]}`;
}

export function formatMonthLabel(value: unknown): string {
  const p = dateParts(value);
  return `${MONTH_ABBR_ID[p.month - 1]} ${p.year}`;
}

export function formatShortDateLabel(value: unknown): string {
  const p = dateParts(value);
  return `${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]}`;
}

export function validIsoDate(value: string | undefined | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) ? null : value;
}

export function normalizeTextFilter(value: string | undefined | null): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed && trimmed.toLowerCase() !== 'semua' ? trimmed : null;
}

export interface EcoRangeOptions {
  start?: string;
  end?: string;
  days?: number;
  customer?: string;
  area?: string;
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function formatViolationTime(dateValue: unknown, waktu: string): string {
  const p = dateParts(dateValue);
  const hhmm = waktu.slice(0, 5);
  return `${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]} · ${hhmm} WIB`;
}

function toIsoDate(value: unknown): string {
  const p = dateParts(value);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Baris eco terbaru hasil import sebagian id-nya NULL; buat id tampil stabil dari konten baris. */
export function ecoViolationDisplayId(row: { id: unknown; plate: string; driver: string; jenis: string; waktu: string }): string {
  if (row.id !== null && row.id !== undefined && row.id !== '') return `ECO-${row.id}`;
  const hash = createHash('md5').update(`${row.plate}|${row.driver}|${row.jenis}|${row.waktu}`).digest('hex');
  return `ECO-${hash.slice(0, 8).toUpperCase()}`;
}

interface LeadtimeRow {
  bucket: unknown;
  ontime_count: number;
  delay_count: number;
  trips: number;
}

interface EcoBreakdownRow {
  jenis: string;
  count: number;
}

interface EcoViolationRow {
  id: string | number | null;
  plate: string;
  driver: string;
  jenis: string;
  urgensi: string;
  detail: string;
  lokasi: string;
  waktu: string;
  d: unknown;
}

@Injectable()
export class DashboardService {
  constructor(private readonly database: DatabaseService) {}

  /** Resolve rentang tanggal efektif: parameter start/end bila valid, selain itu jendela hari dari tanggal eco maksimum. */
  private async resolveEcoRange(options: EcoRangeOptions, fallbackDays = 30): Promise<{ start: string; end: string }> {
    let start = validIsoDate(options.start);
    let end = validIsoDate(options.end);
    if (start && end) return start <= end ? { start, end } : { start: end, end: start };
    const rows = await this.database.query<{ m: unknown }>(`
      WITH ${ECO_PARSED_CTE} SELECT max(d) AS m FROM parsed`);
    const maxDate = rows[0]?.m ? toIsoDate(rows[0].m) : new Date().toISOString().slice(0, 10);
    if (start && !end) end = maxDate;
    if (end && !start) start = shiftIsoDate(end, -(fallbackDays - 1));
    if (!start && !end) {
      end = maxDate;
      start = shiftIsoDate(end, -(fallbackDays - 1));
    }
    return { start: start as string, end: end as string };
  }

  async getLeadtimeTrend(range: LeadtimeRange): Promise<{ range: LeadtimeRange; points: LeadtimePoint[] }> {
    const rows = await this.database.query<LeadtimeRow>(this.leadtimeTrendSql(range));
    const points = rows.map((row) => ({
      label: range === 'kuartal' ? formatMonthLabel(row.bucket) : formatDayLabel(row.bucket),
      ontime: row.trips > 0 ? Math.round((row.ontime_count / row.trips) * 1000) / 10 : 0,
      delay: row.delay_count,
      trips: row.trips,
    }));
    return { range, points };
  }

  private leadtimeTrendSql(range: LeadtimeRange): string {
    const maxCte = `mx AS (SELECT max(tanggal) AS m FROM leadtimes WHERE tanggal >= DATE '2020-01-01')`;
    const evaluatedJoin = `${EVALUASI} IS NOT NULL`;
    if (range === '7hari') {
      return `
        WITH ${maxCte},
        days AS (SELECT generate_series(mx.m - 6, mx.m, INTERVAL '1 day')::date AS d FROM mx)
        SELECT days.d AS bucket, ${LEADTIME_COUNTS}
        FROM days
        LEFT JOIN leadtimes l ON l.tanggal = days.d AND ${evaluatedJoin}
        GROUP BY days.d
        ORDER BY days.d`;
    }
    if (range === '30hari') {
      return `
        WITH ${maxCte},
        buckets AS (
          SELECT g AS idx, (mx.m - g * 4 - 3)::date AS s, (mx.m - g * 4)::date AS e
          FROM mx, generate_series(0, 7) AS g
        )
        SELECT b.s AS bucket, ${LEADTIME_COUNTS}
        FROM buckets b
        LEFT JOIN leadtimes l ON l.tanggal BETWEEN b.s AND b.e AND ${evaluatedJoin}
        GROUP BY b.s, b.idx
        ORDER BY b.idx DESC`;
    }
    return `
      WITH ${maxCte},
      months AS (
        SELECT generate_series(
          date_trunc('month', mx.m) - INTERVAL '2 months',
          date_trunc('month', mx.m),
          INTERVAL '1 month'
        )::date AS mth
        FROM mx
      )
      SELECT months.mth AS bucket, ${LEADTIME_COUNTS}
      FROM months
      LEFT JOIN leadtimes l ON date_trunc('month', l.tanggal) = months.mth AND ${evaluatedJoin}
      GROUP BY months.mth
      ORDER BY months.mth`;
  }

  async getEcoBreakdown(): Promise<{ categories: EcoBreakdownItem[]; total: number; periodDays: number; periodEnd: string | null }> {
    const rows = await this.database.query<EcoBreakdownRow & { period_end: unknown }>(`
      WITH ${ECO_PARSED_CTE}, mx AS (SELECT max(d) AS m FROM parsed)
      SELECT p.jenis, count(*)::int AS count, (SELECT m FROM mx) AS period_end
      FROM parsed p, mx
      WHERE p.d >= mx.m - 29
      GROUP BY p.jenis
      ORDER BY count DESC`);
    const categories = rows.map((row) => ({
      key: ecoCategoryKey(row.jenis),
      label: row.jenis,
      count: row.count,
    }));
    const total = categories.reduce((sum, c) => sum + c.count, 0);
    const periodEndRaw = rows[0]?.period_end;
    return {
      categories,
      total,
      periodDays: 30,
      periodEnd: periodEndRaw ? toIsoDate(periodEndRaw) : null,
    };
  }

  async getEcoViolations(options: {
    limit?: number;
    severity?: EcoSeverity | 'semua';
    category?: EcoCategoryKey | 'semua';
    q?: string;
    offset?: number;
    start?: string;
    end?: string;
    customer?: string;
    area?: string;
  }): Promise<{ violations: EcoViolationItem[]; total30d: number; totalFiltered: number }> {
    const limit = Math.min(Math.max(options.limit ?? 6, 1), 50);
    const offset = Math.min(Math.max(options.offset ?? 0, 0), 10_000);
    const severity = options.severity ?? 'semua';
    const category = options.category ?? 'semua';
    const categoryJenis = category === 'semua' ? 'semua' : ECO_JENIS_BY_CATEGORY[category];
    const qPattern = options.q?.trim() ? `%${options.q.trim()}%` : '';
    const startDate = validIsoDate(options.start);
    const endDate = validIsoDate(options.end);
    const customer = normalizeTextFilter(options.customer);
    const area = normalizeTextFilter(options.area);
    const rows = await this.database.query<EcoViolationRow>(`
      WITH ${ECO_PARSED_CTE}, mx AS (SELECT max(d) AS m FROM parsed),
      mapped AS (
        SELECT *, ${ECO_SEVERITY_EXPR} AS severity
        FROM parsed
      )
      SELECT id, plate, driver, jenis, urgensi, detail, lokasi, waktu, d
      FROM mapped, mx
      WHERE d IS NOT NULL
        AND ($1 = 'semua' OR severity = $1)
        AND ($3 = 'semua' OR jenis = $3)
        AND ($4 = '' OR driver ILIKE $4 OR plate ILIKE $4 OR lokasi ILIKE $4 OR jenis ILIKE $4)
        AND ($6::date IS NULL OR d >= $6)
        AND ($7::date IS NULL OR d <= $7)
        AND ($8::text IS NULL OR customer = $8)
        AND ($9::text IS NULL OR area = $9)
      ORDER BY d DESC, waktu DESC, id DESC
      LIMIT $2 OFFSET $5`, [severity, limit, categoryJenis, qPattern, offset, startDate, endDate, customer, area]);

    const filteredRows = await this.database.query<{ total: number }>(`
      WITH ${ECO_PARSED_CTE},
      mapped AS (
        SELECT *, ${ECO_SEVERITY_EXPR} AS severity
        FROM parsed
      )
      SELECT count(*)::int AS total FROM mapped
      WHERE d IS NOT NULL
        AND ($1 = 'semua' OR severity = $1)
        AND ($2 = 'semua' OR jenis = $2)
        AND ($3 = '' OR driver ILIKE $3 OR plate ILIKE $3 OR lokasi ILIKE $3 OR jenis ILIKE $3)
        AND ($4::date IS NULL OR d >= $4)
        AND ($5::date IS NULL OR d <= $5)
        AND ($6::text IS NULL OR customer = $6)
        AND ($7::text IS NULL OR area = $7)`, [
      severity,
      categoryJenis,
      qPattern,
      startDate,
      endDate,
      customer,
      area,
    ]);

    const totalRows = await this.database.query<{ total: number }>(`
      WITH ${ECO_PARSED_CTE}, mx AS (SELECT max(d) AS m FROM parsed)
      SELECT count(*)::int AS total FROM parsed, mx WHERE d >= mx.m - 29`);

    const violations = rows.map((row) => {
      const category = ecoCategoryKey(row.jenis);
      const sev = ecoSeverity(row.jenis, row.urgensi, row.detail);
      const isSpeed = /^\d+(\.\d+)?$/.test(row.detail.trim());
      return {
        id: ecoViolationDisplayId(row),
        category,
        typeLabel: row.jenis,
        driver: row.driver,
        plate: row.plate,
        location: row.lokasi,
        detail: category === 'overspeed' && isSpeed ? `${row.detail} km/jam` : row.detail && row.detail !== '-' ? row.detail : 'Terdeteksi smartphone',
        time: formatViolationTime(row.d, row.waktu),
        severity: sev,
        scoreDelta: ecoScoreDelta(category, sev),
      };
    });
    return { violations, total30d: totalRows[0]?.total ?? 0, totalFiltered: filteredRows[0]?.total ?? 0 };
  }

  async getEcoTrend(options: EcoRangeOptions = {}): Promise<{
    days: number;
    start: string;
    end: string;
    points: EcoTrendPoint[];
    periodEnd: string | null;
  }> {
    const fallbackDays = [7, 14, 30].includes(options.days ?? -1) ? (options.days as number) : 14;
    const range = await this.resolveEcoRange(options, fallbackDays);
    const spanDays = Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000) + 1;
    if (spanDays > 92) range.start = shiftIsoDate(range.end, -91);
    const customer = normalizeTextFilter(options.customer);
    const area = normalizeTextFilter(options.area);
    const rows = await this.database.query<{
      bucket: unknown;
      total: number;
      overspeed: number;
      pengereman: number;
      akselerasi: number;
      tikungan: number;
    }>(`
      WITH ${ECO_PARSED_CTE},
      days AS (SELECT generate_series($1::date, $2::date, INTERVAL '1 day')::date AS d)
      SELECT days.d AS bucket,
        count(p.jenis)::int AS total,
        count(*) FILTER (WHERE p.jenis = 'Kecepatan Melebihi Batas Aman')::int AS overspeed,
        count(*) FILTER (WHERE p.jenis = 'Perlambatan Mendadak')::int AS pengereman,
        count(*) FILTER (WHERE p.jenis = 'Akselerasi Mendadak')::int AS akselerasi,
        count(*) FILTER (WHERE p.jenis = 'Tikungan Tajam')::int AS tikungan
      FROM days
      LEFT JOIN parsed p ON p.d = days.d
        AND ($3::text IS NULL OR p.customer = $3)
        AND ($4::text IS NULL OR p.area = $4)
      GROUP BY days.d
      ORDER BY days.d`, [range.start, range.end, customer, area]);
    const points = rows.map((row) => ({
      date: toIsoDate(row.bucket),
      label: formatShortDateLabel(row.bucket),
      total: row.total,
      overspeed: row.overspeed,
      pengereman: row.pengereman,
      akselerasi: row.akselerasi,
      tikungan: row.tikungan,
    }));
    return {
      days: points.length,
      start: range.start,
      end: range.end,
      points,
      periodEnd: points[points.length - 1]?.date ?? null,
    };
  }

  async getEcoTopDrivers(options: {
    mode?: 'violators' | 'safest';
    days?: number;
    limit?: number;
    start?: string;
    end?: string;
    customer?: string;
    area?: string;
    category?: EcoCategoryKey | 'semua';
  }): Promise<{ mode: 'violators' | 'safest'; days: number; drivers: EcoDriverRank[] }> {
    const mode = options.mode === 'safest' ? 'safest' : 'violators';
    const fallbackDays = [7, 14, 30].includes(options.days ?? -1) ? (options.days as number) : 30;
    const range = await this.resolveEcoRange(options, fallbackDays);
    const days = Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000) + 1;
    const customer = normalizeTextFilter(options.customer);
    const area = normalizeTextFilter(options.area);
    const categoryJenis =
      !options.category || options.category === 'semua' ? 'semua' : ECO_JENIS_BY_CATEGORY[options.category];
    const limit = Math.min(Math.max(options.limit ?? 10, 1), 25);
    if (mode === 'safest') {
      const rows = await this.database.query<{ driver: string; plate: string | null; violations: number }>(`
        WITH ${ECO_PARSED_CTE}
        SELECT drv.name AS driver, drv.no_polisi AS plate, count(p.id)::int AS violations
        FROM drivers drv
        LEFT JOIN parsed p ON p.driver_id = drv.id
          AND p.d BETWEEN $1::date AND $2::date
          AND ($3::text IS NULL OR p.customer = $3)
          AND ($4::text IS NULL OR p.area = $4)
          AND ($6 = 'semua' OR p.jenis = $6)
        GROUP BY drv.name, drv.no_polisi
        ORDER BY violations ASC, drv.name ASC
        LIMIT $5`, [range.start, range.end, customer, area, limit, categoryJenis]);
      return {
        mode,
        days,
        drivers: rows.map((row) => ({ driver: row.driver, plate: row.plate ?? '', violations: row.violations, kritis: 0, score: 0 })),
      };
    }
    const rows = await this.database.query<{ driver: string; plate: string | null; violations: number; kritis: number; score: number }>(`
      WITH ${ECO_PARSED_CTE}, mx AS (SELECT max(d) AS m FROM parsed),
      scored AS (
        SELECT *,
          ${ECO_SEVERITY_EXPR} AS severity,
          (CASE jenis
             WHEN 'Kecepatan Melebihi Batas Aman' THEN 3
             WHEN 'Perlambatan Mendadak' THEN 2
             WHEN 'Tikungan Tajam' THEN 2
             ELSE 1
           END) AS score_base
        FROM parsed
      )
      SELECT driver,
        mode() WITHIN GROUP (ORDER BY plate) AS plate,
        count(*)::int AS violations,
        count(*) FILTER (WHERE severity = 'KRITIS')::int AS kritis,
        sum(score_base + (CASE WHEN severity = 'KRITIS' THEN 1 ELSE 0 END))::int AS score
      FROM scored
      WHERE d BETWEEN $1::date AND $2::date AND driver <> ''
        AND ($3::text IS NULL OR customer = $3)
        AND ($4::text IS NULL OR area = $4)
        AND ($6 = 'semua' OR jenis = $6)
      GROUP BY driver
      ORDER BY violations DESC, kritis DESC, driver ASC
      LIMIT $5`, [range.start, range.end, customer, area, limit, categoryJenis]);
    return {
      mode,
      days,
      drivers: rows.map((row) => ({ driver: row.driver, plate: row.plate ?? '', violations: row.violations, kritis: row.kritis, score: row.score })),
    };
  }

  async getEcoMapPoints(options: EcoRangeOptions & { limit?: number; category?: EcoCategoryKey | 'semua' } = {}): Promise<{ points: EcoMapPoint[] }> {
    const limit = Math.min(Math.max(options.limit ?? 250, 1), 500);
    const range = await this.resolveEcoRange(options, 30);
    const customer = normalizeTextFilter(options.customer);
    const area = normalizeTextFilter(options.area);
    const categoryJenis = !options.category || options.category === 'semua' ? 'semua' : ECO_JENIS_BY_CATEGORY[options.category];
    const rows = await this.database.query<{
      lat: number;
      lng: number;
      jenis: string;
      urgensi: string;
      detail: string;
      driver: string;
      plate: string;
      lokasi: string;
      waktu: string;
      d: unknown;
    }>(`
      WITH ${ECO_PARSED_CTE}
      SELECT lat_raw::double precision AS lat, lng_raw::double precision AS lng,
        jenis, urgensi, detail, driver, plate, lokasi, waktu, d
      FROM parsed
      WHERE d BETWEEN $1::date AND $2::date
        AND ($3::text IS NULL OR customer = $3)
        AND ($4::text IS NULL OR area = $4)
        AND ($5 = 'semua' OR jenis = $5)
        AND lat_raw ~ '^-?[0-9]+(\\.[0-9]+)?$'
        AND lng_raw ~ '^-?[0-9]+(\\.[0-9]+)?$'
        AND lat_raw::double precision BETWEEN -11 AND 6
        AND lng_raw::double precision BETWEEN 95 AND 141
      ORDER BY d DESC, waktu DESC
      LIMIT $6`, [range.start, range.end, customer, area, categoryJenis, limit]);
    const points = rows.map((row) => {
      const category = ecoCategoryKey(row.jenis);
      const sev = ecoSeverity(row.jenis, row.urgensi, row.detail);
      const isSpeed = /^\d+(\.\d+)?$/.test(row.detail.trim());
      return {
        lat: row.lat,
        lng: row.lng,
        category,
        severity: sev,
        driver: row.driver,
        plate: row.plate,
        location: row.lokasi,
        detail: category === 'overspeed' && isSpeed ? `${row.detail} km/jam` : row.detail && row.detail !== '-' ? row.detail : 'Terdeteksi smartphone',
        time: formatViolationTime(row.d, row.waktu),
      };
    });
    return { points };
  }

  async getEcoFilterOptions(): Promise<{
    customers: { value: string; count: number }[];
    areas: { value: string; count: number }[];
  }> {
    const [customers, areas] = await Promise.all([
      this.database.query<{ value: string; count: number }>(`
        SELECT "Customer" AS value, count(*)::int AS count
        FROM eco_driving_violations
        WHERE coalesce("Customer", '') <> ''
        GROUP BY 1 ORDER BY 2 DESC LIMIT 30`),
      this.database.query<{ value: string; count: number }>(`
        SELECT "Area" AS value, count(*)::int AS count
        FROM eco_driving_violations
        WHERE coalesce("Area", '') <> ''
        GROUP BY 1 ORDER BY 2 DESC LIMIT 30`),
    ]);
    return { customers, areas };
  }
}

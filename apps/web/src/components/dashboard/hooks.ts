import * as React from 'react'
import { supabase as LIVE_SUPABASE } from '@/lib/supabase'
import {
  ecoBreakdownData,
  ecoMapPointsDemo,
  ecoSafestDriversDemo,
  ecoTopDriversDemo,
  ecoTrendDemo,
  ecoViolationsData,
  computeLtProcessesDemo,
  computeLtReasonsDemo,
  computeLtTrendDemo,
  filterLtTripsDemo,
  journalTripsDemo,
  LT_AREAS_DEMO,
  leadtimeTripsDemo,
  computeLtFleetPlanningDemo,
  dashboardSummaryDemo,
  dashboardTenkoDemo,
  dashboardTripsDemo,
  groupJournalVehiclesDemo,
  planningHourlyDemo,
  planningKpiDemo,
  planningRitaseDemo,
  planningTopArmadaDemo,
  planningTopDriversDemo,
  planningTrendDemo,
  planningTripsDemo,
  planningTujuanDemo,
  co2SummaryDemo,
  co2TrendDemo,
  tenkoChecksDemo,
  tenkoCausesDemo,
  tenkoKpiDemo,
  tenkoParetoDemo,
  tenkoStatusDemo,
  tenkoTrendDemo,
  type EcoCategory,
  type EcoCategoryKey,
  type EcoDriverRank,
  type EcoMapPoint,
  type EcoSeverity,
  type EcoTrendPoint,
  type EcoViolation,
  type DashboardSummary,
  type DashboardTenkoRow,
  type JournalTripRow,
  type LeadtimeDailyPoint,
  type LeadtimePoint,
  type LeadtimeRangeKey,
  type JournalVehicleRow,
  type LtFleetPlanningRow,
  type LtProcessRow,
  type LtReasonRow,
  type LtTripRow,
  type PlanningKpi,
  type PlanningTrendPoint,
  type PlanningTripRow,
  type Co2Summary,
  type Co2TrendPoint,
  type TenkoCauseDriverRow,
  type TenkoCauseRow,
  type TenkoCheckRow,
  type TenkoKpi,
  type TenkoParetoRow,
  type TenkoStatusRow,
  type TenkoTrendPoint,
} from './data'

export type ViolationFilter = 'semua' | EcoSeverity

export interface EcoQueryParams {
  start?: string
  end?: string
  customer?: string
  area?: string
}

function isDemoMode(): boolean {
  try {
    return localStorage.getItem('fleetora-demo-bypass') === '1'
  } catch {
    return false
  }
}

/** Client live hanya di luar mode demo; mode demo selalu memakai data demo lokal. */
function db() {
  return isDemoMode() ? null : LIVE_SUPABASE
}

const MONTH_ABBR_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const WEEKDAY_ABBR_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function dateParts(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return { year, month, day, weekday }
}

function formatDayLabel(iso: string): string {
  const p = dateParts(iso)
  return `${WEEKDAY_ABBR_ID[p.weekday]}, ${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]}`
}

function formatShortDateLabel(iso: string): string {
  const p = dateParts(iso)
  return `${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]}`
}

function formatViolationTime(isoDate: string, waktu: string): string {
  if (!isoDate) return waktu ? `${waktu.slice(0, 5)} WIB` : '—'
  const p = dateParts(isoDate)
  return `${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]} · ${waktu.slice(0, 5)} WIB`
}

function nullIfSemua(value?: string): string | null {
  return value && value !== 'semua' ? value : null
}

function demoDaysFromRange(params: EcoQueryParams): number {
  if (params.start && params.end) {
    const diff = Math.round((Date.parse(params.end) - Date.parse(params.start)) / 86_400_000) + 1
    return Math.min(Math.max(diff, 1), 31)
  }
  return 14
}

const ECO_SCORE_BASE: Record<EcoCategoryKey, number> = {
  pengereman: 2,
  overspeed: 3,
  akselerasi: 1,
  tikungan: 2,
}

interface EcoParsedRow {
  id: number | string | null
  category: EcoCategoryKey
  severity: EcoSeverity
  driver: string
  plate: string
  lokasi: string
  detail: string
  waktu: string
  d: string
  jenis?: string
}

function hashDisplayId(seed: string): string {
  let hash = 5381
  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0
  }
  return `ECO-${hash.toString(16).toUpperCase().padStart(8, '0').slice(0, 8)}`
}

function formatEcoDetail(category: EcoCategoryKey, detail: string): string {
  const trimmed = (detail ?? '').trim()
  if (category === 'overspeed' && /^\d+(\.\d+)?$/.test(trimmed)) return `${trimmed} km/jam`
  return trimmed && trimmed !== '-' ? trimmed : 'Terdeteksi smartphone'
}

function mapEcoRow(row: EcoParsedRow): EcoViolation {
  const sev = row.severity
  const base = ECO_SCORE_BASE[row.category] ?? 1
  return {
    id: row.id !== null && row.id !== undefined && row.id !== '' ? `ECO-${row.id}` : hashDisplayId(`${row.plate}|${row.driver}|${row.waktu}`),
    category: row.category,
    typeLabel: ecoBreakdownData.find((c) => c.key === row.category)?.label ?? row.category,
    driver: row.driver,
    plate: row.plate,
    location: row.lokasi,
    detail: formatEcoDetail(row.category, row.detail),
    time: formatViolationTime(row.d, row.waktu),
    severity: sev,
    scoreDelta: -(base + (sev === 'KRITIS' ? 1 : 0)),
  }
}

const PARSED_COLUMNS = 'id,category,severity,driver,plate,lokasi,detail,waktu,d'

/** Tren leadtime dashboard dari RPC Supabase; fallback demo bila belum terhubung. */
export function useLeadtimeTrend(range: LeadtimeRangeKey): { points: LeadtimePoint[]; live: boolean; loading: boolean } {
  const daysMap: Record<LeadtimeRangeKey, number> = { '7hari': 7, '30hari': 30, kuartal: 90 }
  const days = daysMap[range]
  const endDate = new Date()
  const endIso = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`
  const startDate = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - (days - 1))
  const startIso = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`
  const { rows, live, loading } = useLtRows<LeadtimeDailyPoint>(
    'fleetora_lt_trend',
    { p_start: startIso, p_end: endIso, p_area: null, p_process: 'DELIVERY' },
    () => computeLtTrendDemo(filterLtTripsDemo(startIso, endIso, 'semua'), startIso, endIso, 'DELIVERY'),
  )
  const points = React.useMemo<LeadtimePoint[]>(
    () =>
      rows.map((row) => {
        const evaluated = row.ontime_count + row.advance_count + row.delay_count
        return {
          label: formatDayLabel(row.bucket),
          ontime: evaluated > 0 ? Math.round(((row.ontime_count + row.advance_count) / evaluated) * 1000) / 10 : 0,
          delay: row.delay_count,
          trips: row.trips,
        }
      }),
    [rows],
  )
  return { points, live, loading }
}

interface EcoTrendRpcRow {
  bucket: string
  total: number
  overspeed: number
  pengereman: number
  akselerasi: number
  tikungan: number
}

function mapTrendRows(rows: EcoTrendRpcRow[]): EcoTrendPoint[] {
  return rows.map((row) => ({
    date: String(row.bucket).slice(0, 10),
    label: formatShortDateLabel(String(row.bucket).slice(0, 10)),
    total: row.total,
    overspeed: row.overspeed,
    pengereman: row.pengereman,
    akselerasi: row.akselerasi,
    tikungan: row.tikungan,
  }))
}

/** Breakdown eco 30 hari terakhir untuk kartu dashboard; warna dari kamus frontend. */
export function useEcoBreakdown(): { categories: EcoCategory[]; total: number; live: boolean; loading: boolean } {
  const [categories, setCategories] = React.useState<EcoCategory[]>(ecoBreakdownData)
  const [total, setTotal] = React.useState(() => ecoBreakdownData.reduce((s, c) => s + c.count, 0))
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setCategories(ecoBreakdownData)
      setLive(false)
      setLoading(false)
      return
    }
    db()!
      .rpc('fleetora_eco_trend', { p_start: null, p_end: null, p_days: 30, p_customer: null, p_area: null })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setCategories(ecoBreakdownData)
          setLive(false)
          return
        }
        const rows = data as EcoTrendRpcRow[]
        const sums: Record<EcoCategoryKey, number> = {
          overspeed: rows.reduce((s, r) => s + r.overspeed, 0),
          pengereman: rows.reduce((s, r) => s + r.pengereman, 0),
          akselerasi: rows.reduce((s, r) => s + r.akselerasi, 0),
          tikungan: rows.reduce((s, r) => s + r.tikungan, 0),
        }
        setCategories(ecoBreakdownData.map((c) => ({ ...c, count: sums[c.key] })))
        setTotal(Object.values(sums).reduce((s, n) => s + n, 0))
        setLive(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { categories, total, live, loading }
}

/** Daftar pelanggaran terbaru kartu dashboard dari view ter-parse. */
export function useEcoViolations(filter: ViolationFilter): { rows: EcoViolation[]; live: boolean; total30d: number; loading: boolean } {
  const demoRows = filter === 'semua' ? ecoViolationsData : ecoViolationsData.filter((v) => v.severity === filter)
  const [rows, setRows] = React.useState<EcoViolation[]>(demoRows)
  const [live, setLive] = React.useState(false)
  const [total30d, setTotal30d] = React.useState(128)
  const [loading, setLoading] = React.useState(!!db())

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setRows(filter === 'semua' ? ecoViolationsData : ecoViolationsData.filter((v) => v.severity === filter))
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    let query = db()!
      .from('fleetora_eco_parsed')
      .select(PARSED_COLUMNS)
      .order('d', { ascending: false })
      .order('waktu', { ascending: false })
      .order('id', { ascending: false })
      .limit(6)
    if (filter !== 'semua') query = query.eq('severity', filter)
    void Promise.all([
      query,
      db()!.rpc('fleetora_eco_trend', { p_start: null, p_end: null, p_days: 30, p_customer: null, p_area: null }),
    ]).then(([violationsResult, trendResult]) => {
      if (cancelled) return
      setLoading(false)
      if (violationsResult.error || !violationsResult.data?.length) {
        setRows(filter === 'semua' ? ecoViolationsData : ecoViolationsData.filter((v) => v.severity === filter))
        setLive(false)
        return
      }
      setRows((violationsResult.data as EcoParsedRow[]).map(mapEcoRow))
      if (!trendResult.error && trendResult.data?.length) {
        setTotal30d((trendResult.data as EcoTrendRpcRow[]).reduce((s, r) => s + r.total, 0))
      }
      setLive(true)
    })
    return () => {
      cancelled = true
    }
  }, [filter])

  return { rows, live, total30d, loading }
}

/** Tren pelanggaran per hari halaman Eco Driving dari RPC; fallback pola demo. */
export function useEcoTrend(params: EcoQueryParams & { days?: number }): { points: EcoTrendPoint[]; live: boolean; settled: boolean; loading: boolean } {
  const [points, setPoints] = React.useState<EcoTrendPoint[]>(() => ecoTrendDemo(demoDaysFromRange(params)))
  const [live, setLive] = React.useState(false)
  const [settled, setSettled] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(params)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setPoints(ecoTrendDemo(demoDaysFromRange(params)))
      setLive(false)
      setSettled(true)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_eco_trend', {
        p_start: params.start ?? null,
        p_end: params.end ?? null,
        p_days: params.days ?? 14,
        p_customer: nullIfSemua(params.customer),
        p_area: nullIfSemua(params.area),
      })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setPoints(ecoTrendDemo(demoDaysFromRange(params)))
          setLive(false)
          return
        }
        setPoints(mapTrendRows(data as EcoTrendRpcRow[]))
        setLive(true)
      })
      .then(
        () => {
          if (!cancelled) setSettled(true)
        },
        () => {
          if (!cancelled) setSettled(true)
        },
      )
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { points, live, settled, loading }
}

export type DriverRankMode = 'violators' | 'safest'

/** Ranking driver dari RPC; mode violators atau safest (0 pelanggaran). */
export function useEcoTopDrivers(
  mode: DriverRankMode,
  params: EcoQueryParams & { days?: number; category?: EcoCategoryKey | 'semua' },
): { drivers: EcoDriverRank[]; live: boolean; loading: boolean } {
  const demo = mode === 'safest' ? ecoSafestDriversDemo : ecoTopDriversDemo
  const [drivers, setDrivers] = React.useState<EcoDriverRank[]>(demo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(params)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setDrivers(mode === 'safest' ? ecoSafestDriversDemo : ecoTopDriversDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_eco_top_drivers', {
        p_mode: mode,
        p_start: params.start ?? null,
        p_end: params.end ?? null,
        p_days: params.days ?? 30,
        p_customer: nullIfSemua(params.customer),
        p_area: nullIfSemua(params.area),
        p_category: params.category ?? 'semua',
        p_limit: 10,
      })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setDrivers(mode === 'safest' ? ecoSafestDriversDemo : ecoTopDriversDemo)
          setLive(false)
          return
        }
        setDrivers(data as EcoDriverRank[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, key])

  return { drivers, live, loading }
}

/** Titik pelanggaran peta dari RPC (koordinat valid, sudah terfilter tanggal/kategori). */
export function useEcoMapPoints(
  params: EcoQueryParams & { category?: EcoCategoryKey | 'semua' } = {},
): { points: EcoMapPoint[]; live: boolean; settled: boolean; loading: boolean } {
  const [points, setPoints] = React.useState<EcoMapPoint[]>(ecoMapPointsDemo)
  const [live, setLive] = React.useState(false)
  const [settled, setSettled] = React.useState(false)
  const key = JSON.stringify(params)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setPoints(ecoMapPointsDemo)
      setLive(false)
      setSettled(true)
      return
    }
    db()!
      .rpc('fleetora_eco_map_points', {
        p_start: params.start ?? null,
        p_end: params.end ?? null,
        p_days: 30,
        p_customer: nullIfSemua(params.customer),
        p_area: nullIfSemua(params.area),
        p_category: params.category ?? 'semua',
        p_limit: 250,
      })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error || !data?.length) {
          setPoints(ecoMapPointsDemo)
          setLive(false)
          return
        }
        setPoints(
          (data as {
            lat: number
            lng: number
            category: EcoCategoryKey
            severity: EcoSeverity
            driver: string
            plate: string
            location: string
            detail: string
            waktu: string
            d: string
          }[]).map((row) => ({
            lat: row.lat,
            lng: row.lng,
            category: row.category,
            severity: row.severity,
            driver: row.driver,
            plate: row.plate,
            location: row.location,
            detail: formatEcoDetail(row.category, row.detail),
            time: formatViolationTime(row.d, row.waktu),
          })),
        )
        setLive(true)
      })
      .then(
        () => {
          if (!cancelled) setSettled(true)
        },
        () => {
          if (!cancelled) setSettled(true)
        },
      )
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { points, live, settled, loading: db()! ? !settled : false }
}

export interface EcoFilterOption {
  value: string
  count: number
}

/** Opsi customer & area dari view Supabase; fallback demo bila belum terhubung. */
export function useEcoFilterOptions(): { customers: EcoFilterOption[]; areas: EcoFilterOption[]; live: boolean } {
  const [customers, setCustomers] = React.useState<EcoFilterOption[]>([
    { value: 'PT Samudra Logistik', count: 42 },
    { value: 'Toko Melati', count: 31 },
  ])
  const [areas, setAreas] = React.useState<EcoFilterOption[]>([
    { value: 'Karawang', count: 56 },
    { value: 'Cikarang', count: 28 },
  ])
  const [live, setLive] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setLive(false)
      return
    }
    void Promise.all([
      db()!.from('fleetora_eco_customers').select('value,count').order('count', { ascending: false }).limit(30),
      db()!.from('fleetora_eco_areas').select('value,count').order('count', { ascending: false }).limit(30),
    ]).then(([customerResult, areaResult]) => {
      if (cancelled) return
      if (!customerResult.error && customerResult.data?.length) setCustomers(customerResult.data as EcoFilterOption[])
      if (!areaResult.error && areaResult.data?.length) setAreas(areaResult.data as EcoFilterOption[])
      setLive(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return { customers, areas, live }
}

export interface ViolationLogFilters extends EcoQueryParams {
  q: string
  severity: ViolationFilter
  category: EcoCategoryKey | 'semua'
}

/** Violation logs halaman Eco Driving dari view ter-parse dengan pagination. */
export function useViolationLogs(filters: ViolationLogFilters): {
  rows: EcoViolation[]
  totalFiltered: number
  live: boolean
  loading: boolean
  loadMore: () => void
} {
  const pageSize = 10
  const [rows, setRows] = React.useState<EcoViolation[]>([])
  const [totalFiltered, setTotalFiltered] = React.useState(0)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const filtersRef = React.useRef(filters)
  filtersRef.current = filters

  const applyDemoFallback = React.useCallback((offset: number, append: boolean) => {
    const { q, severity, category } = filtersRef.current
    const term = q.trim().toLowerCase()
    const filtered = ecoViolationsData.filter((v) => {
      if (severity !== 'semua' && v.severity !== severity) return false
      if (category !== 'semua' && v.category !== category) return false
      if (term && !`${v.driver} ${v.plate} ${v.location} ${v.typeLabel}`.toLowerCase().includes(term)) return false
      return true
    })
    setRows((prev) => (append ? [...prev, ...filtered.slice(offset, offset + pageSize)] : filtered.slice(0, pageSize)))
    setTotalFiltered(filtered.length)
    setLive(false)
  }, [])

  const fetchPage = React.useCallback(
    async (offset: number, append: boolean) => {
      const { q, severity, category, start, end, customer, area } = filtersRef.current
      setLoading(true)
      try {
        if (!db()) {
          applyDemoFallback(offset, append)
          return
        }
        let query = db()!
          .from('fleetora_eco_parsed')
          .select(PARSED_COLUMNS, { count: 'exact' })
          .order('d', { ascending: false })
          .order('waktu', { ascending: false })
          .order('id', { ascending: false })
          .range(offset, offset + pageSize - 1)
        if (severity !== 'semua') query = query.eq('severity', severity)
        if (category !== 'semua') query = query.eq('category', category)
        if (start) query = query.gte('d', start)
        if (end) query = query.lte('d', end)
        if (customer && customer !== 'semua') query = query.eq('customer', customer)
        if (area && area !== 'semua') query = query.eq('area', area)
        const term = q.trim().replace(/[%_,()]/g, '')
        if (term) {
          query = query.or(`driver.ilike.%${term}%,plate.ilike.%${term}%,lokasi.ilike.%${term}%,jenis.ilike.%${term}%`)
        }
        const { data, count, error } = await query
        if (error) throw error
        const mapped = ((data ?? []) as EcoParsedRow[]).map(mapEcoRow)
        setRows((prev) => (append ? [...prev, ...mapped] : mapped))
        setTotalFiltered(count ?? mapped.length)
        setLive(true)
      } catch {
        applyDemoFallback(offset, append)
      } finally {
        setLoading(false)
      }
    },
    [applyDemoFallback],
  )

  React.useEffect(() => {
    void fetchPage(0, false)
  }, [filters.q, filters.severity, filters.category, filters.start, filters.end, filters.customer, filters.area, fetchPage])

  const loadMore = React.useCallback(() => {
    if (loading || rows.length >= totalFiltered) return
    void fetchPage(rows.length, true)
  }, [fetchPage, loading, rows.length, totalFiltered])

  return { rows, totalFiltered, live, loading, loadMore }
}

/* ------------------------------------------------------------------ */
/* Planning Operasional                                                */
/* ------------------------------------------------------------------ */

export type PlanningStatusFilter = 'semua' | 'ONTIME' | 'LATE'

export interface PlanningFilters extends EcoQueryParams {
  /** Pencarian teks bebas khusus tabel rencana perjalanan (server-side). */
  search?: string
  armada?: string
  driver?: string
  tujuan?: string
  ritase?: string
  /** Cross-filter dari chart: status keberangkatan (ONTIME/LATE). */
  status?: PlanningStatusFilter | string
  /** Cross-filter dari chart jam: jam keberangkatan aktual (0-23). */
  jam?: number | null
}

function planningRpcParams(filters: PlanningFilters) {
  return {
    p_start: filters.start ?? null,
    p_end: filters.end ?? null,
    p_days: 30,
    p_armada: nullIfSemua(filters.armada),
    p_driver: filters.driver && filters.driver !== 'semua' ? filters.driver : null,
    p_tujuan: nullIfSemua(filters.tujuan),
    p_ritase: nullIfSemua(filters.ritase),
    p_status: nullIfSemua(filters.status),
    p_jam: filters.jam ?? null,
  }
}

export function usePlanningKpi(filters: PlanningFilters): { kpi: PlanningKpi; live: boolean; loading: boolean } {
  const [kpi, setKpi] = React.useState<PlanningKpi>(planningKpiDemo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setKpi(planningKpiDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_kpi', planningRpcParams(filters))
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setKpi(planningKpiDemo)
          setLive(false)
          return
        }
        setKpi(data[0] as PlanningKpi)
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { kpi, live, loading }
}

export function usePlanningTrend(filters: PlanningFilters): { points: PlanningTrendPoint[]; live: boolean; loading: boolean } {
  const [points, setPoints] = React.useState<PlanningTrendPoint[]>(() => planningTrendDemo(30))
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setPoints(planningTrendDemo(30))
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_trend', planningRpcParams(filters))
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setPoints(planningTrendDemo(30))
          setLive(false)
          return
        }
        setPoints(
          (data as (Omit<PlanningTrendPoint, 'label' | 'date'> & { bucket: string })[]).map((row) => ({
            ...row,
            date: String(row.bucket).slice(0, 10),
            label: formatShortDateLabel(String(row.bucket).slice(0, 10)),
          })),
        )
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { points, live, loading }
}

export function usePlanningTujuan(
  filters: PlanningFilters,
): { items: { tujuan: string; total: number }[]; live: boolean; loading: boolean } {
  const [items, setItems] = React.useState(planningTujuanDemo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setItems(planningTujuanDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_tujuan_breakdown', planningRpcParams(filters))
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setItems(planningTujuanDemo)
          setLive(false)
          return
        }
        setItems(data as { tujuan: string; total: number }[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { items, live, loading }
}

export function usePlanningRitase(
  filters: PlanningFilters,
): { items: { ritase: string; total: number }[]; live: boolean; loading: boolean } {
  const [items, setItems] = React.useState(planningRitaseDemo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setItems(planningRitaseDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_ritase_stats', planningRpcParams(filters))
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setItems(planningRitaseDemo)
          setLive(false)
          return
        }
        setItems(data as { ritase: string; total: number }[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { items, live, loading }
}

export function usePlanningHourly(
  filters: PlanningFilters,
): { items: { jam: number; total: number }[]; live: boolean; loading: boolean } {
  const [items, setItems] = React.useState(planningHourlyDemo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setItems(planningHourlyDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_hourly', planningRpcParams(filters))
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setItems(planningHourlyDemo)
          setLive(false)
          return
        }
        setItems(data as { jam: number; total: number }[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { items, live, loading }
}

export interface PlanningTopArmada {
  nopol: string
  total: number
  drivers: number
  ontime_pct: number
}

export interface PlanningTopDriver {
  driver_id: string | null
  driver: string
  total: number
  ontime_pct: number
}

export function usePlanningTopArmada(
  filters: PlanningFilters,
): { items: PlanningTopArmada[]; live: boolean; loading: boolean } {
  const [items, setItems] = React.useState<PlanningTopArmada[]>(planningTopArmadaDemo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setItems(planningTopArmadaDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_top_armada', { ...planningRpcParams(filters), p_limit: 10 })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setItems(planningTopArmadaDemo)
          setLive(false)
          return
        }
        setItems(data as PlanningTopArmada[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { items, live, loading }
}

export function usePlanningTopDrivers(
  filters: PlanningFilters,
): { items: PlanningTopDriver[]; live: boolean; loading: boolean } {
  const [items, setItems] = React.useState<PlanningTopDriver[]>(planningTopDriversDemo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setItems(planningTopDriversDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_planning_top_drivers', { ...planningRpcParams(filters), p_limit: 10 })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setItems(planningTopDriversDemo)
          setLive(false)
          return
        }
        setItems(data as PlanningTopDriver[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { items, live, loading }
}

export interface PlanningOptions {
  armadas: { value: string; label: string; hint?: string }[]
  drivers: { value: string; label: string; hint?: string }[]
  tujuans: { value: string; label: string; hint?: string }[]
  ritases: { value: string; label: string; hint?: string }[]
}

export function usePlanningOptions(): PlanningOptions & { live: boolean } {
  const demo: PlanningOptions = {
    armadas: planningTopArmadaDemo.map((a) => ({ value: a.nopol, label: a.nopol })),
    drivers: planningTopDriversDemo.map((d) => ({ value: d.driver_id ?? d.driver, label: d.driver })),
    tujuans: planningTujuanDemo.map((t) => ({ value: t.tujuan, label: t.tujuan, hint: `${t.total} ritase` })),
    ritases: planningRitaseDemo.map((r) => ({ value: r.ritase, label: r.ritase, hint: `${r.total} ritase` })),
  }
  const [options, setOptions] = React.useState<PlanningOptions>(demo)
  const [live, setLive] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setOptions(demo)
      setLive(false)
      return
    }
    void Promise.all([
      db()!.from('fleetora_planning_armada').select('nopol,pool,model').order('nopol').limit(600),
      db()!.from('fleetora_planning_drivers').select('id,name,area').order('name').limit(600),
      db()!.from('fleetora_planning_tujuan').select('value,count').order('count', { ascending: false }).limit(60),
      db()!.from('fleetora_planning_ritase_options').select('value,count').order('count', { ascending: false }).limit(30),
    ]).then(([armadaRes, driverRes, tujuanRes, ritaseRes]) => {
      if (cancelled) return
      const next: PlanningOptions = { ...demo }
      if (!armadaRes.error && armadaRes.data?.length) {
        next.armadas = (armadaRes.data as { nopol: string; pool: string; model: string }[]).map((a) => ({
          value: a.nopol,
          label: a.nopol,
          hint: a.pool || a.model || undefined,
        }))
      }
      if (!driverRes.error && driverRes.data?.length) {
        next.drivers = (driverRes.data as { id: string; name: string; area: string }[]).map((d) => ({
          value: d.id,
          label: d.name,
          hint: d.area || undefined,
        }))
      }
      if (!tujuanRes.error && tujuanRes.data?.length) {
        next.tujuans = (tujuanRes.data as EcoFilterOption[]).map((t) => ({
          value: t.value,
          label: t.value,
          hint: `${t.count.toLocaleString('id-ID')} ritase`,
        }))
      }
      if (!ritaseRes.error && ritaseRes.data?.length) {
        next.ritases = (ritaseRes.data as EcoFilterOption[]).map((r) => ({
          value: r.value,
          label: r.value,
          hint: `${r.count.toLocaleString('id-ID')} ritase`,
        }))
      }
      setOptions(next)
      setLive(true)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { ...options, live }
}

/** Tabel rencana perjalanan dengan pagination (load more). */
export function usePlanningTrips(filters: PlanningFilters): {
  rows: PlanningTripRow[]
  total: number
  live: boolean
  loading: boolean
  loadMore: () => void
} {
  const pageSize = 10
  const [rows, setRows] = React.useState<PlanningTripRow[]>([])
  const [total, setTotal] = React.useState(0)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const filtersRef = React.useRef(filters)
  filtersRef.current = filters
  const key = JSON.stringify(filters)

  const applyDemoFallback = React.useCallback((offset: number, append: boolean) => {
    const f = filtersRef.current
    const filtered = planningTripsDemo.filter((row) => {
      if (f.armada && f.armada !== 'semua' && row.nopol !== f.armada) return false
      if (f.tujuan && f.tujuan !== 'semua' && row.tujuan !== f.tujuan) return false
      if (f.ritase && f.ritase !== 'semua' && row.ritase !== f.ritase) return false
      if (f.status && f.status !== 'semua' && row.status !== f.status) return false
      if (f.jam !== null && f.jam !== undefined) {
        const hour = row.actual_outpool ? Number.parseInt(row.actual_outpool.slice(0, 2), 10) : NaN
        if (hour !== f.jam) return false
      }
      const term = f.search?.trim().toLowerCase() ?? ''
      if (term && !`${row.id} ${row.nopol} ${row.driver} ${row.ritase} ${row.tujuan} ${row.pdc_muat} ${row.area} ${row.shift} ${row.status}`.toLowerCase().includes(term)) return false
      return true
    })
    setRows((prev) => (append ? [...prev, ...filtered.slice(offset, offset + pageSize)] : filtered.slice(0, pageSize)))
    setTotal(filtered.length)
    setLive(false)
  }, [])

  const fetchPage = React.useCallback(
    async (offset: number, append: boolean) => {
      setLoading(true)
      try {
        if (!db()) {
          applyDemoFallback(offset, append)
          return
        }
        const { data, error } = await db()!.rpc('fleetora_planning_trips', {
          ...planningRpcParams(filtersRef.current),
          p_search: filtersRef.current.search?.trim() ? filtersRef.current.search.trim() : null,
          p_limit: pageSize,
          p_offset: offset,
        })
        if (error) throw error
        const mapped = (data ?? []) as PlanningTripRow[]
        setRows((prev) => (append ? [...prev, ...mapped] : mapped))
        setTotal(mapped[0]?.total_count ?? (append ? rows.length + mapped.length : mapped.length))
        setLive(true)
      } catch {
        applyDemoFallback(offset, append)
      } finally {
        setLoading(false)
      }
    },
    [applyDemoFallback, rows.length],
  )

  React.useEffect(() => {
    void fetchPage(0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const loadMore = React.useCallback(() => {
    if (loading || rows.length >= total) return
    void fetchPage(rows.length, true)
  }, [fetchPage, loading, rows.length, total])

  return { rows, total, live, loading, loadMore }
}

/* ------------------------------------------------------------------ */
/* Leadtime page (tabel leadtimes via fleetora_lt_*)                   */
/* ------------------------------------------------------------------ */

export interface LeadtimePageFilters {
  start?: string
  end?: string
  area?: string
  /** Cross-filter proses: hanya trip delay pada proses ini (tabel detail). */
  process?: string
  /** Cross-filter reason delay dari chart Reason Delay. */
  reason?: string
  /** Pencarian teks bebas khusus tabel detail trip (server-side). */
  search?: string
}

function ltRpcParams(filters: LeadtimePageFilters) {
  return {
    p_start: filters.start ?? null,
    p_end: filters.end ?? null,
    p_area: nullIfSemua(filters.area),
  }
}

function useLtRows<T>(
  rpcName: string,
  params: Record<string, unknown>,
  demo: () => T[],
): { rows: T[]; live: boolean; loading: boolean } {
  const [rows, setRows] = React.useState<T[]>(() => demo())
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(params)

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setRows(demo())
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!.rpc(rpcName, params).then(({ data, error }) => {
      if (cancelled) return
      setLoading(false)
      if (error) {
        setRows(demo())
        setLive(false)
        return
      }
      setRows((data ?? []) as T[])
      setLive(true)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { rows, live, loading }
}

export function useLeadtimeProcesses(filters: LeadtimePageFilters) {
  return useLtRows<LtProcessRow>('fleetora_lt_processes', ltRpcParams(filters), () =>
    computeLtProcessesDemo(filterLtTripsDemo(filters.start ?? '', filters.end ?? '', filters.area ?? 'semua')),
  )
}

export function useLeadtimeReasons(filters: LeadtimePageFilters) {
  return useLtRows<LtReasonRow>('fleetora_lt_reasons', ltRpcParams(filters), () =>
    computeLtReasonsDemo(filterLtTripsDemo(filters.start ?? '', filters.end ?? '', filters.area ?? 'semua')),
  )
}

export function useLeadtimeDailyTrend(filters: LeadtimePageFilters) {
  const demo = () =>
    computeLtTrendDemo(
      filterLtTripsDemo(filters.start ?? '', filters.end ?? '', filters.area ?? 'semua'),
      filters.start ?? '',
      filters.end ?? '',
      filters.process,
    )
  const { rows, live, loading } = useLtRows<LeadtimeDailyPoint>(
    'fleetora_lt_trend',
    {
      ...ltRpcParams(filters),
      p_process: filters.process && filters.process !== 'semua' ? filters.process : null,
    },
    demo,
  )
  const points = React.useMemo<LeadtimeDailyPoint[]>(
    () => rows.map((r) => ({ ...r, label: r.label ? r.label : formatShortDateLabel(r.bucket) })),
    [rows],
  )
  return { points, live, loading }
}

/** Tabel detail leadtime dengan pagination (load more). */
export function useLeadtimeTrips(filters: LeadtimePageFilters): {
  rows: LtTripRow[]
  total: number
  live: boolean
  loading: boolean
  loadMore: () => void
} {
  const pageSize = 10
  const [rows, setRows] = React.useState<LtTripRow[]>([])
  const [total, setTotal] = React.useState(0)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const filtersRef = React.useRef(filters)
  filtersRef.current = filters
  const key = JSON.stringify(filters)

  const applyDemoFallback = React.useCallback((offset: number, append: boolean) => {
    const f = filtersRef.current
    const processDev: Record<string, keyof LtTripRow> = {
      OUTPOOL: 'dev_outpool',
      IN_PDC: 'dev_inpdc',
      DELIVERY: 'dev_delivery',
      BACKTOPOOL: 'dev_btp',
    }
    const filteredAll = filterLtTripsDemo(f.start ?? '', f.end ?? '', f.area ?? 'semua')
    const processKey = f.process && f.process !== 'semua' ? f.process : null
    const reasonField: Record<string, keyof LtTripRow> = {
      OUTPOOL: 'rd_outpool',
      IN_PDC: 'rd_inpdc',
      DELIVERY: 'rd_delivery',
      BACKTOPOOL: 'rd_btp',
    }
    const afterProcess =
      processKey && processDev[processKey]
        ? filteredAll.filter((r) => ((r[processDev[processKey]] as number | null) ?? -999) > 15)
        : filteredAll
    const filtered = f.reason
      ? afterProcess.filter((r) =>
          processKey && reasonField[processKey]
            ? r[reasonField[processKey]] === f.reason
            : r.rd_outpool === f.reason || r.rd_inpdc === f.reason || r.rd_delivery === f.reason || r.rd_btp === f.reason,
        )
      : afterProcess
    const term = f.search?.trim().toLowerCase() ?? ''
    const searched = term
      ? filtered.filter((r) =>
          `${r.id} ${r.nopol} ${r.driver} ${r.ritase} ${r.area} ${r.shift} ${r.pdc_muat} ${r.pdc_bongkar} ${r.keterangan ?? ''} ${r.rd_outpool ?? ''} ${r.rd_inpdc ?? ''} ${r.rd_delivery ?? ''} ${r.rd_btp ?? ''}`
            .toLowerCase()
            .includes(term),
        )
      : filtered
    setRows((prev) => (append ? [...prev, ...searched.slice(offset, offset + pageSize)] : searched.slice(0, pageSize)))
    setTotal(searched.length)
    setLive(false)
  }, [])

  const fetchPage = React.useCallback(
    async (offset: number, append: boolean) => {
      setLoading(true)
      try {
        if (!db()) {
          applyDemoFallback(offset, append)
          return
        }
        const f = filtersRef.current
        const { data, error } = await db()!.rpc('fleetora_lt_trips', {
          ...ltRpcParams(f),
          p_process: f.process && f.process !== 'semua' ? f.process : null,
          p_reason: f.reason && f.reason !== 'semua' ? f.reason : null,
          p_search: f.search?.trim() ? f.search.trim() : null,
          p_limit: pageSize,
          p_offset: offset,
        })
        if (error) throw error
        const mapped = (data ?? []) as LtTripRow[]
        setRows((prev) => (append ? [...prev, ...mapped] : mapped))
        setTotal(mapped[0]?.total_count ?? (append ? rows.length + mapped.length : mapped.length))
        setLive(true)
      } catch {
        applyDemoFallback(offset, append)
      } finally {
        setLoading(false)
      }
    },
    [applyDemoFallback, rows.length],
  )

  React.useEffect(() => {
    void fetchPage(0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const loadMore = React.useCallback(() => {
    if (loading || rows.length >= total) return
    void fetchPage(rows.length, true)
  }, [fetchPage, loading, rows.length, total])

  return { rows, total, live, loading, loadMore }
}

export function useLeadtimeAreas(): { value: string; label: string; hint?: string }[] {
  const demoOptions = LT_AREAS_DEMO.map((a) => ({
    value: a,
    label: a,
    hint: `${leadtimeTripsDemo.filter((r) => r.area === a).length} trip demo`,
  }))
  const [options, setOptions] = React.useState(demoOptions)
  React.useEffect(() => {
    if (!db()) return
    let cancelled = false
    db()!
      .from('fleetora_lt_areas')
      .select('value,count')
      .order('count', { ascending: false })
      .limit(60)
      .then(({ data, error }) => {
        if (cancelled || error || !data?.length) return
        setOptions(
          (data as EcoFilterOption[]).map((o) => ({
            value: o.value,
            label: o.value,
            hint: `${o.count.toLocaleString('id-ID')} trip`,
          })),
        )
      })
    return () => {
      cancelled = true
    }
  }, [])
  return options
}

/* ------------------------------------------------------------------ */
/* Journal Trip (tabel trips via fleetora_journal_trips)               */
/* ------------------------------------------------------------------ */

export interface JournalFilters {
  start?: string
  end?: string
  shift?: string
  area?: string
  ritase?: string
  armada?: string
  driver?: string
  /** Demo-only: cocokkan nama driver (RPC memakai uuid). */
  driverName?: string
}

export function useLeadtimeFleetPlanning(filters: LeadtimePageFilters) {
  return useLtRows<LtFleetPlanningRow>('fleetora_lt_fleet_planning', ltRpcParams(filters), () =>
    computeLtFleetPlanningDemo(filterLtTripsDemo(filters.start ?? '', filters.end ?? '', filters.area ?? 'semua')),
  )
}

function filterJournalDemo(filters: JournalFilters): JournalTripRow[] {
  return journalTripsDemo().filter((r) => {
    if (filters.start && r.tanggal < filters.start) return false
    if (filters.end && r.tanggal > filters.end) return false
    if (filters.shift && filters.shift !== 'semua' && r.shift !== filters.shift) return false
    if (filters.area && filters.area !== 'semua' && r.area !== filters.area) return false
    if (filters.ritase && filters.ritase !== 'semua' && r.ritase !== filters.ritase) return false
    if (filters.armada && filters.armada !== 'semua' && r.nopol !== filters.armada) return false
    if (filters.driverName && r.driver !== filters.driverName) return false
    return true
  })
}

export function useJournalVehicles(filters: JournalFilters) {
  const base: JournalFilters = { start: filters.start, end: filters.end, shift: filters.shift, area: filters.area, ritase: filters.ritase }
  return useLtRows<JournalVehicleRow>(
    'fleetora_journal_vehicles',
    {
      p_start: base.start ?? null,
      p_end: base.end ?? null,
      p_shift: nullIfSemua(base.shift),
      p_area: nullIfSemua(base.area),
      p_ritase: nullIfSemua(base.ritase),
    },
    () => groupJournalVehiclesDemo(filterJournalDemo(base)),
  )
}

export function useJournalTrips(filters: JournalFilters): {
  rows: JournalTripRow[]
  total: number
  live: boolean
  loading: boolean
} {
  const demoRows = () => filterJournalDemo(filters)
  const [rows, setRows] = React.useState<JournalTripRow[]>(() => demoRows())
  const [total, setTotal] = React.useState(0)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    const f = filters
    let cancelled = false
    if (!db()) {
      const filtered = filterJournalDemo(f)
      setRows(filtered.slice(0, 200))
      setTotal(filtered.length)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_journal_trips', {
        p_start: f.start ?? null,
        p_end: f.end ?? null,
        p_shift: nullIfSemua(f.shift),
        p_area: nullIfSemua(f.area),
        p_ritase: nullIfSemua(f.ritase),
        p_armada: nullIfSemua(f.armada),
        p_driver: f.driver && f.driver !== 'semua' ? f.driver : null,
        p_limit: 200,
      })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error) {
          const filtered = filterJournalDemo(f)
          setRows(filtered.slice(0, 200))
          setTotal(filtered.length)
          setLive(false)
          return
        }
        const mapped = (data ?? []) as JournalTripRow[]
        setRows(mapped)
        setTotal(mapped[0]?.total_count ?? mapped.length)
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { rows, total, live, loading }
}

export interface JournalOptions {
  areas: { value: string; label: string; hint?: string }[]
  shifts: { value: string; label: string; hint?: string }[]
  ritases: { value: string; label: string; hint?: string }[]
}

export function useJournalOptions(): JournalOptions {
  const demo = React.useMemo<JournalOptions>(() => {
    const all = journalTripsDemo()
    const countBy = (get: (r: JournalTripRow) => string) => {
      const m = new Map<string, number>()
      for (const r of all) m.set(get(r), (m.get(get(r)) ?? 0) + 1)
      return [...m.entries()].map(([value, count]) => ({ value, label: value, hint: `${count} trip demo` }))
    }
    return {
      areas: countBy((r) => r.area),
      shifts: countBy((r) => r.shift),
      ritases: countBy((r) => r.ritase),
    }
  }, [])
  const [options, setOptions] = React.useState<JournalOptions>(demo)
  React.useEffect(() => {
    if (!db()) return
    let cancelled = false
    void Promise.all([
      db()!.from('fleetora_journal_areas').select('value,count').order('count', { ascending: false }).limit(60),
      db()!.from('fleetora_journal_shifts').select('value,count').order('count', { ascending: false }).limit(10),
      db()!.from('fleetora_planning_ritase_options').select('value,count').order('count', { ascending: false }).limit(30),
    ]).then(([areaRes, shiftRes, ritaseRes]) => {
      if (cancelled) return
      const toOpts = (res: { data: unknown; error: unknown }) =>
        !res.error && Array.isArray(res.data) && res.data.length
          ? (res.data as EcoFilterOption[]).map((o) => ({
              value: o.value,
              label: o.value,
              hint: `${o.count.toLocaleString('id-ID')} trip`,
            }))
          : null
      setOptions((prev) => ({
        areas: toOpts(areaRes) ?? prev.areas,
        shifts: toOpts(shiftRes) ?? prev.shifts,
        ritases: toOpts(ritaseRes) ?? prev.ritases,
      }))
    })
    return () => {
      cancelled = true
    }
  }, [])
  return options
}

/* ------------------------------------------------------------------ */
/* Dashboard Tenko (tenko + tenko_checks via fleetora_tenko_*)         */
/* ------------------------------------------------------------------ */

export interface TenkoFilters {
  start?: string
  end?: string
  area?: string
  customer?: string
  personel?: string
}

function tenkoRpcParams(filters: TenkoFilters) {
  return {
    p_start: filters.start ?? null,
    p_end: filters.end ?? null,
    p_area: nullIfSemua(filters.area),
    p_customer: nullIfSemua(filters.customer),
    p_personel: nullIfSemua(filters.personel),
  }
}

function useTenkoRows<T>(
  rpcName: string,
  params: Record<string, unknown>,
  demo: () => T[],
): { rows: T[]; live: boolean; loading: boolean } {
  return useLtRows<T>(rpcName, params, demo)
}

/** KPI tenko (total & abnormal per jenis) dari RPC; demo bila belum terhubung. */
export function useTenkoKpi(filters: TenkoFilters): { kpi: TenkoKpi; live: boolean; loading: boolean } {
  const { rows, live, loading } = useTenkoRows<TenkoKpi>('fleetora_tenko_kpi', tenkoRpcParams(filters), () => [tenkoKpiDemo])
  return { kpi: rows[0] ?? tenkoKpiDemo, live, loading }
}

/** Tren harian tenko (total, abnormal, rata-rata vital). */
export function useTenkoTrend(filters: TenkoFilters) {
  const { rows, live, loading } = useTenkoRows<TenkoTrendPoint>('fleetora_tenko_trend', tenkoRpcParams(filters), () =>
    tenkoTrendDemo(filters.start ?? '', filters.end ?? ''),
  )
  const points = React.useMemo<import('./data').TenkoTrendPoint[]>(
    () => rows.map((r) => ({ ...r, label: r.label ? r.label : formatShortDateLabel(r.bucket) })),
    [rows],
  )
  return { points, live, loading }
}

/** Pareto abnormalitas tenko. */
export function useTenkoPareto(filters: TenkoFilters) {
  return useTenkoRows<TenkoParetoRow>('fleetora_tenko_pareto', tenkoRpcParams(filters), () => tenkoParetoDemo)
}

/** Cause breakdown abnormalitas kesehatan (rincian penyebab di samping Pareto). */
export function useTenkoCauses(filters: TenkoFilters) {
  return useTenkoRows<TenkoCauseRow>('fleetora_tenko_causes', tenkoRpcParams(filters), () => tenkoCausesDemo)
}

/** Distribusi hasil pemeriksaan tenko (donut). */
export function useTenkoStatus(filters: TenkoFilters) {
  return useTenkoRows<TenkoStatusRow>('fleetora_tenko_status', tenkoRpcParams(filters), () => tenkoStatusDemo)
}


/** Drill-down Cause Breakdown: driver abnormal per penyebab (demo dikelompokkan dari data demo). */
export function useTenkoCauseDrivers(filters: TenkoFilters, cause: string | null): {
  rows: TenkoCauseDriverRow[]
  live: boolean
  loading: boolean
} {
  const [rows, setRows] = React.useState<TenkoCauseDriverRow[]>([])
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const key = JSON.stringify({ ...filters, cause })

  const applyDemo = React.useCallback(() => {
    const matchCause = (r: TenkoCheckRow): boolean => {
      const sis = r.sistolik ?? 0
      const dia = r.diastolik ?? 0
      switch (cause) {
        case 'Hipertensi berat': return sis >= 160 || dia >= 100
        case 'Tensi tinggi': return (sis >= 130 || dia >= 85) && !(sis >= 160 || dia >= 100)
        case 'Tensi rendah': return sis < 90 || dia < 60
        case 'Suhu tinggi': return (r.suhu ?? 0) > 37.5
        case 'Suhu rendah': return (r.suhu ?? 99) < 35.5
        case 'Alkohol terdeteksi': return (r.alkohol ?? 0) > 0
        case 'Denyut tinggi': return (r.denyut ?? 0) > 100
        case 'Denyut rendah': return (r.denyut ?? 999) < 60
        case 'Tidur kurang (<6 jam)': return (r.tidur ?? 99) < 6
        default: return false
      }
    }
    const filtered = filterTenkoDemo(tenkoChecksDemo, filters).filter(matchCause)
    const grouped = new Map<string, TenkoCauseDriverRow>()
    for (const r of filtered) {
      const existing = grouped.get(r.driver_name)
      if (existing) {
        existing.findings += 1
        if (r.tanggal > existing.latest_tanggal) {
          existing.latest_tanggal = r.tanggal
          existing.last_sistolik = r.sistolik
          existing.last_diastolik = r.diastolik
          existing.last_suhu = r.suhu
          existing.nopol = r.nopol
          existing.area = r.area
        }
      } else {
        grouped.set(r.driver_name, {
          driver_id: '',
          driver_name: r.driver_name,
          avatar: r.avatar ?? null,
          is_assistant: r.is_assistant,
          nopol: r.nopol,
          area: r.area,
          findings: 1,
          latest_tanggal: r.tanggal,
          last_sistolik: r.sistolik,
          last_diastolik: r.diastolik,
          last_suhu: r.suhu,
        })
      }
    }
    setRows([...grouped.values()].sort((a, b) => b.findings - a.findings))
    setLive(false)
  }, [cause, filters])

  React.useEffect(() => {
    let cancelled = false
    if (!cause) {
      setRows([])
      setLive(false)
      setLoading(false)
      return
    }
    if (!db()) {
      setLoading(true)
      applyDemo()
      if (!cancelled) setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .rpc('fleetora_tenko_cause_drivers', { ...tenkoRpcParams(filters), p_cause: cause })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error) {
          applyDemo()
          return
        }
        setRows((data ?? []) as TenkoCauseDriverRow[])
        setLive(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { rows, live, loading }
}

export interface TenkoCheckFilters extends TenkoFilters {
  /** Cross-filter kartu skor: tensi | suhu | alkohol | tidak_layak */
  flag?: string
  search?: string
}

function filterTenkoDemo(rows: TenkoCheckRow[], f: TenkoCheckFilters): TenkoCheckRow[] {
  const term = f.search?.trim().toLowerCase() ?? ''
  return rows.filter((r) => {
    if (f.start && r.tanggal < f.start) return false
    if (f.end && r.tanggal > f.end) return false
    if (f.area && f.area !== 'semua' && r.area !== f.area) return false
    if (f.customer && f.customer !== 'semua' && r.customer !== f.customer) return false
    if (f.personel === 'assistant' && !r.is_assistant) return false
    if (f.personel === 'driver' && r.is_assistant) return false
    if (f.flag === 'tensi' && !((r.sistolik ?? 0) >= 130 || (r.diastolik ?? 0) >= 85)) return false
    if (f.flag === 'suhu' && !((r.suhu ?? 0) > 37.5)) return false
    if (f.flag === 'alkohol' && !((r.alkohol ?? 0) > 0)) return false
    if ((f.flag === 'tidak_layak' || f.flag === 'ng') && r.hasil !== 'NG') return false
    if (term && !`${r.driver_name} ${r.nopol} ${r.area} ${r.customer} ${r.rute} ${r.fail_reason}`.toLowerCase().includes(term)) return false
    return true
  })
}

/** Tabel detail pemeriksaan tenko dengan pagination (load more) + search + cross-filter flag. */
export function useTenkoChecks(filters: TenkoCheckFilters): {
  rows: TenkoCheckRow[]
  total: number
  live: boolean
  loading: boolean
  loadMore: () => void
} {
  const pageSize = 10
  const [rows, setRows] = React.useState<TenkoCheckRow[]>([])
  const [total, setTotal] = React.useState(0)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const filtersRef = React.useRef(filters)
  filtersRef.current = filters
  const key = JSON.stringify(filters)

  const applyDemoFallback = React.useCallback((offset: number, append: boolean) => {
    const filtered = filterTenkoDemo(tenkoChecksDemo, filtersRef.current)
    setRows((prev) => (append ? [...prev, ...filtered.slice(offset, offset + pageSize)] : filtered.slice(0, pageSize)))
    setTotal(filtered.length)
    setLive(false)
  }, [])

  const fetchPage = React.useCallback(
    async (offset: number, append: boolean) => {
      setLoading(true)
      try {
        if (!db()) {
          applyDemoFallback(offset, append)
          return
        }
        const f = filtersRef.current
        const { data, error } = await db()!.rpc('fleetora_tenko_checks', {
          ...tenkoRpcParams(f),
          p_flag: f.flag ?? null,
          p_search: f.search?.trim() ? f.search.trim() : null,
          p_limit: pageSize,
          p_offset: offset,
        })
        if (error) throw error
        const mapped = (data ?? []) as TenkoCheckRow[]
        setRows((prev) => (append ? [...prev, ...mapped] : mapped))
        setTotal(mapped[0]?.total_count ?? (append ? rows.length + mapped.length : mapped.length))
        setLive(true)
      } catch {
        applyDemoFallback(offset, append)
      } finally {
        setLoading(false)
      }
    },
    [applyDemoFallback, rows.length],
  )

  React.useEffect(() => {
    void fetchPage(0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const loadMore = React.useCallback(() => {
    if (loading || rows.length >= total) return
    void fetchPage(rows.length, true)
  }, [fetchPage, loading, rows.length, total])

  return { rows, total, live, loading, loadMore }
}

/** Opsi area & customer tenko dari view gabungan; fallback demo bila belum terhubung. */
export function useTenkoOptions(): {
  areas: { value: string; label: string; hint?: string }[]
  customers: { value: string; label: string; hint?: string }[]
  live: boolean
} {
  const demoAreas = ['TMMIN', 'JBK', 'NGORO', 'ADM', 'SUMATERA', 'KARAWANG', 'BEKASI']
  const demoCustomers = ['TAM', 'TMMIN', 'YAMAHA', 'TOYOTA', 'BYD']
  const [areas, setAreas] = React.useState(demoAreas.map((a) => ({ value: a, label: a })))
  const [customers, setCustomers] = React.useState(demoCustomers.map((c) => ({ value: c, label: c })))
  const [live, setLive] = React.useState(false)
  React.useEffect(() => {
    if (!db()) return
    let cancelled = false
    void Promise.all([
      db()!.from('fleetora_tenko_areas').select('value,count').order('count', { ascending: false }).limit(40),
      db()!.from('fleetora_tenko_customers').select('value,count').order('count', { ascending: false }).limit(40),
    ]).then(([areaRes, custRes]) => {
      if (cancelled) return
      const toOpts = (res: { data: unknown; error: unknown }) =>
        !res.error && Array.isArray(res.data) && res.data.length
          ? (res.data as EcoFilterOption[]).map((o) => ({
              value: o.value,
              label: o.value,
              hint: `${o.count.toLocaleString('id-ID')} cek`,
            }))
          : null
      const a = toOpts(areaRes)
      const c = toOpts(custRes)
      if (a) setAreas(a)
      if (c) setCustomers(c)
      if (a || c) setLive(true)
    })
    return () => {
      cancelled = true
    }
  }, [])
  return { areas, customers, live }
}

/* ------------------------------------------------------------------ */
/* Emisi CO2 (trips x faktor per ritase via fleetora_co2_*)            */
/* ------------------------------------------------------------------ */

export interface Co2Filters {
  start?: string
  end?: string
  area?: string
  granularity?: string
}

function co2RpcParams(filters: Co2Filters) {
  return {
    p_start: filters.start ?? null,
    p_end: filters.end ?? null,
    p_area: nullIfSemua(filters.area),
  }
}

/** Total CO2 (aktual/Bekasi/Karawang) dari RPC; demo bila belum terhubung. */
export function useCo2Summary(filters: Co2Filters): { summary: Co2Summary; live: boolean; loading: boolean } {
  const { rows, live, loading } = useLtRows<Co2Summary>('fleetora_co2_summary', co2RpcParams(filters), () => [co2SummaryDemo])
  return { summary: rows[0] ?? co2SummaryDemo, live, loading }
}

/** Tren CO2 per bucket granularitas (Ritase + estimasi Bekasi/Karawang). */
export function useCo2Trend(filters: Co2Filters) {
  const { rows, live, loading } = useLtRows<Co2TrendPoint>(
    'fleetora_co2_trend',
    { ...co2RpcParams(filters), p_granularity: filters.granularity ?? 'monthly' },
    () => co2TrendDemo(filters.start ?? '', filters.end ?? '', filters.granularity ?? 'monthly'),
  )
  const points = React.useMemo<Co2TrendPoint[]>(
    () => rows.map((r) => ({ ...r, label: r.label ? r.label : formatShortDateLabel(r.bucket) })),
    [rows],
  )
  return { points, live, loading }
}

/** Opsi area CO2 dari trips; fallback daftar area umum bila belum terhubung. */
export function useCo2Areas(): { value: string; label: string; hint?: string }[] {
  const demoAreas = ['TMMIN', 'JBK', 'ADM', 'NGORO', 'SINGLE CARRIER']
  const [options, setOptions] = React.useState(demoAreas.map((a) => ({ value: a, label: a })))
  React.useEffect(() => {
    if (!db()) return
    let cancelled = false
    db()!
      .from('fleetora_co2_areas')
      .select('value,count')
      .order('count', { ascending: false })
      .limit(60)
      .then(({ data, error }) => {
        if (cancelled || error || !data?.length) return
        setOptions(
          (data as EcoFilterOption[]).map((o) => ({
            value: o.value,
            label: o.value,
            hint: `${o.count.toLocaleString('id-ID')} ritase`,
          })),
        )
      })
    return () => {
      cancelled = true
    }
  }, [])
  return options
}

/* ------------------------------------------------------------------ */
/* Dashboard utama (metrik atas, panel riwayat, tabel aktivitas)       */
/* ------------------------------------------------------------------ */

/** Ringkasan dashboard dari RPC; demo hanya bila Supabase belum terhubung/gagal. */
export function useDashboardSummary(): { summary: DashboardSummary; live: boolean; loading: boolean } {
  const demo = React.useMemo(() => dashboardSummaryDemo(), [])
  const [summary, setSummary] = React.useState<DashboardSummary>(demo)
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setSummary(demo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!.rpc('fleetora_dashboard_summary', {}).then(({ data, error }) => {
      if (cancelled) return
      setLoading(false)
      const row = Array.isArray(data) ? (data[0] as DashboardSummary | undefined) : undefined
      if (error || !row) {
        setSummary(demo)
        setLive(false)
        return
      }
      setSummary(row)
      setLive(true)
    })
    return () => {
      cancelled = true
    }
  }, [demo])

  return { summary, live, loading }
}

/** Trip terbaru untuk panel Riwayat & tabel Aktivitas (tab Trip). */
export function useDashboardTrips(limit = 30): { rows: JournalTripRow[]; live: boolean; loading: boolean } {
  const demo = React.useCallback(() => dashboardTripsDemo().slice(0, limit), [limit])
  const [rows, setRows] = React.useState<JournalTripRow[]>(() => (db() ? [] : demo()))
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setRows(demo())
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!.rpc('fleetora_dashboard_trips', { p_limit: limit }).then(({ data, error }) => {
      if (cancelled) return
      setLoading(false)
      if (error) {
        setRows(demo())
        setLive(false)
        return
      }
      setRows((data ?? []) as JournalTripRow[])
      setLive(true)
    })
    return () => {
      cancelled = true
    }
  }, [demo, limit])

  return { rows, live, loading }
}

/** Pelanggaran eco terbaru untuk tabel Aktivitas (tab Eco Driving). */
export function useDashboardEcoActivities(limit = 30): { rows: EcoViolation[]; live: boolean; loading: boolean } {
  const demo = React.useCallback(() => ecoViolationsData.slice(0, limit), [limit])
  const [rows, setRows] = React.useState<EcoViolation[]>(() => (db() ? [] : demo()))
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setRows(demo())
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!
      .from('fleetora_eco_parsed')
      .select(PARSED_COLUMNS)
      .not('d', 'is', null)
      .order('d', { ascending: false })
      .order('waktu', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit)
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error) {
          setRows(demo())
          setLive(false)
          return
        }
        setRows(((data ?? []) as EcoParsedRow[]).map(mapEcoRow))
        setLive(true)
      })
    return () => {
      cancelled = true
    }
  }, [demo, limit])

  return { rows, live, loading }
}

/** Tenko checks terbaru untuk tabel Aktivitas (tab Tenko). */
export function useDashboardTenko(limit = 30): { rows: DashboardTenkoRow[]; live: boolean; loading: boolean } {
  const demo = React.useCallback(() => dashboardTenkoDemo.slice(0, limit), [limit])
  const [rows, setRows] = React.useState<DashboardTenkoRow[]>(() => (db() ? [] : demo()))
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!db())

  React.useEffect(() => {
    let cancelled = false
    if (!db()) {
      setRows(demo())
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    db()!.rpc('fleetora_dashboard_tenko', { p_limit: limit }).then(({ data, error }) => {
      if (cancelled) return
      setLoading(false)
      if (error) {
        setRows(demo())
        setLive(false)
        return
      }
      setRows((data ?? []) as DashboardTenkoRow[])
      setLive(true)
    })
    return () => {
      cancelled = true
    }
  }, [demo, limit])

  return { rows, live, loading }
}

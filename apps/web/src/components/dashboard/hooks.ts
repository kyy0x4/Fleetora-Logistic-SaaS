import * as React from 'react'
import { supabase } from '@/lib/supabase'
import {
  ecoBreakdownData,
  ecoMapPointsDemo,
  ecoSafestDriversDemo,
  ecoTopDriversDemo,
  ecoTrendDemo,
  ecoViolationsData,
  leadtimeTrendData,
  planningHourlyDemo,
  planningKpiDemo,
  planningRitaseDemo,
  planningTopArmadaDemo,
  planningTopDriversDemo,
  planningTrendDemo,
  planningTripsDemo,
  planningTujuanDemo,
  type EcoCategory,
  type EcoCategoryKey,
  type EcoDriverRank,
  type EcoMapPoint,
  type EcoSeverity,
  type EcoTrendPoint,
  type EcoViolation,
  type LeadtimePoint,
  type LeadtimeRangeKey,
  type PlanningKpi,
  type PlanningTrendPoint,
  type PlanningTripRow,
} from './data'

export type ViolationFilter = 'semua' | EcoSeverity

export interface EcoQueryParams {
  start?: string
  end?: string
  customer?: string
  area?: string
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

function formatMonthLabel(iso: string): string {
  const p = dateParts(iso)
  return `${MONTH_ABBR_ID[p.month - 1]} ${p.year}`
}

function formatShortDateLabel(iso: string): string {
  const p = dateParts(iso)
  return `${String(p.day).padStart(2, '0')} ${MONTH_ABBR_ID[p.month - 1]}`
}

function formatViolationTime(isoDate: string, waktu: string): string {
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
  const [points, setPoints] = React.useState<LeadtimePoint[]>(leadtimeTrendData[range])
  const [live, setLive] = React.useState(false)
  const [loading, setLoading] = React.useState(!!supabase)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setPoints(leadtimeTrendData[range])
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
      .rpc('fleetora_leadtime_trend', { p_range: range })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error || !data?.length) {
          setPoints(leadtimeTrendData[range])
          setLive(false)
          return
        }
        const rows = data as { bucket: string; ontime_count: number; delay_count: number; trips: number }[]
        setPoints(
          rows.map((row) => ({
            label: range === 'kuartal' ? formatMonthLabel(row.bucket) : formatDayLabel(row.bucket),
            ontime: row.trips > 0 ? Math.round((row.ontime_count / row.trips) * 1000) / 10 : 0,
            delay: row.delay_count,
            trips: row.trips,
          })),
        )
        setLive(true)
      })
    return () => {
      cancelled = true
    }
  }, [range])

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
  const [loading, setLoading] = React.useState(!!supabase)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setCategories(ecoBreakdownData)
      setLive(false)
      setLoading(false)
      return
    }
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setRows(filter === 'semua' ? ecoViolationsData : ecoViolationsData.filter((v) => v.severity === filter))
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    let query = supabase
      .from('fleetora_eco_parsed')
      .select(PARSED_COLUMNS)
      .order('d', { ascending: false })
      .order('waktu', { ascending: false })
      .order('id', { ascending: false })
      .limit(6)
    if (filter !== 'semua') query = query.eq('severity', filter)
    void Promise.all([
      query,
      supabase.rpc('fleetora_eco_trend', { p_start: null, p_end: null, p_days: 30, p_customer: null, p_area: null }),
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(params)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setPoints(ecoTrendDemo(demoDaysFromRange(params)))
      setLive(false)
      setSettled(true)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(params)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setDrivers(mode === 'safest' ? ecoSafestDriversDemo : ecoTopDriversDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
    if (!supabase) {
      setPoints(ecoMapPointsDemo)
      setLive(false)
      setSettled(true)
      return
    }
    supabase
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

  return { points, live, settled, loading: supabase ? !settled : false }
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
    if (!supabase) {
      setLive(false)
      return
    }
    void Promise.all([
      supabase.from('fleetora_eco_customers').select('value,count').order('count', { ascending: false }).limit(30),
      supabase.from('fleetora_eco_areas').select('value,count').order('count', { ascending: false }).limit(30),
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
        if (!supabase) {
          applyDemoFallback(offset, append)
          return
        }
        let query = supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setKpi(planningKpiDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setPoints(planningTrendDemo(30))
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setItems(planningTujuanDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setItems(planningRitaseDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setItems(planningHourlyDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setItems(planningTopArmadaDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
  const [loading, setLoading] = React.useState(!!supabase)
  const key = JSON.stringify(filters)

  React.useEffect(() => {
    let cancelled = false
    if (!supabase) {
      setItems(planningTopDriversDemo)
      setLive(false)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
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
    if (!supabase) {
      setOptions(demo)
      setLive(false)
      return
    }
    void Promise.all([
      supabase.from('fleetora_planning_armada').select('nopol,pool,model').order('nopol').limit(600),
      supabase.from('fleetora_planning_drivers').select('id,name,area').order('name').limit(600),
      supabase.from('fleetora_planning_tujuan').select('value,count').order('count', { ascending: false }).limit(60),
      supabase.from('fleetora_planning_ritase_options').select('value,count').order('count', { ascending: false }).limit(30),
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
        if (!supabase) {
          applyDemoFallback(offset, append)
          return
        }
        const { data, error } = await supabase.rpc('fleetora_planning_trips', {
          ...planningRpcParams(filtersRef.current),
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

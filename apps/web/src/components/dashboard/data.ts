export type LeadtimeRangeKey = '7hari' | '30hari' | 'kuartal'

export type LeadtimePoint = {
  label: string
  ontime: number
  delay: number
  trips: number
}

export const leadtimeTrendData: Record<LeadtimeRangeKey, LeadtimePoint[]> = {
  '7hari': [
    { label: 'Sen, 30 Nov', ontime: 82, delay: 6, trips: 34 },
    { label: 'Sel, 01 Des', ontime: 88, delay: 4, trips: 36 },
    { label: 'Rab, 02 Des', ontime: 79, delay: 7, trips: 33 },
    { label: 'Kam, 03 Des', ontime: 91, delay: 3, trips: 35 },
    { label: 'Jum, 04 Des', ontime: 84, delay: 5, trips: 32 },
    { label: 'Sab, 05 Des', ontime: 93, delay: 2, trips: 28 },
    { label: 'Min, 06 Des', ontime: 86, delay: 4, trips: 29 },
  ],
  '30hari': [
    { label: '10 Nov', ontime: 78, delay: 18, trips: 84 },
    { label: '14 Nov', ontime: 84, delay: 13, trips: 81 },
    { label: '18 Nov', ontime: 81, delay: 15, trips: 79 },
    { label: '22 Nov', ontime: 88, delay: 10, trips: 86 },
    { label: '26 Nov', ontime: 83, delay: 14, trips: 82 },
    { label: '30 Nov', ontime: 90, delay: 8, trips: 85 },
    { label: '04 Des', ontime: 85, delay: 11, trips: 76 },
    { label: '09 Des', ontime: 87, delay: 9, trips: 71 },
  ],
  kuartal: [
    { label: 'Okt 2026', ontime: 80, delay: 52, trips: 268 },
    { label: 'Nov 2026', ontime: 84, delay: 44, trips: 277 },
    { label: 'Des 2026', ontime: 87, delay: 31, trips: 227 },
  ],
}

export type EcoCategoryKey = 'pengereman' | 'overspeed' | 'akselerasi' | 'tikungan'

export type EcoCategory = {
  key: EcoCategoryKey
  label: string
  count: number
  colorVar: string
  note: string
}

export const ecoBreakdownData: EcoCategory[] = [
  { key: 'pengereman', label: 'Pengereman mendadak', count: 42, colorVar: 'var(--eco-pengereman)', note: 'Penurunan kecepatan > 0,35 g' },
  { key: 'overspeed', label: 'Overspeed', count: 38, colorVar: 'var(--eco-overspeed)', note: 'Di atas batas kecepatan rute' },
  { key: 'akselerasi', label: 'Akselerasi berlebih', count: 31, colorVar: 'var(--eco-akselerasi)', note: 'Kenaikan > 8 km/jam per detik' },
  { key: 'tikungan', label: 'Tikungan tajam', count: 17, colorVar: 'var(--eco-tikungan)', note: 'Kecepatan & sudut belokan tinggi' },
]

export type EcoSeverity = 'KRITIS' | 'PERINGATAN' | 'RINGAN'

export type EcoViolation = {
  id: string
  category: EcoCategoryKey
  typeLabel: string
  driver: string
  plate: string
  location: string
  detail: string
  time: string
  severity: EcoSeverity
  scoreDelta: number
}

export const ecoViolationsData: EcoViolation[] = [
  {
    id: 'ECO-0912',
    category: 'pengereman',
    typeLabel: 'Pengereman mendadak',
    driver: 'Budi Santoso',
    plate: 'B 9123 UT',
    location: 'Jakarta Timur — Tol Dalam Kota',
    detail: '52 → 21 km/jam',
    time: '09.12 WIB',
    severity: 'KRITIS',
    scoreDelta: -4,
  },
  {
    id: 'ECO-0904',
    category: 'overspeed',
    typeLabel: 'Overspeed',
    driver: 'Agus Prasetyo',
    plate: 'B 7822 KJ',
    location: 'Cikarang — Jl. Raya Cikarang',
    detail: '86 km/jam · batas 60',
    time: '08.55 WIB',
    severity: 'KRITIS',
    scoreDelta: -5,
  },
  {
    id: 'ECO-0855',
    category: 'akselerasi',
    typeLabel: 'Akselerasi berlebih',
    driver: 'Rudi Hartono',
    plate: 'B 4451 TX',
    location: 'Gudang A — Area muat',
    detail: '+9 km/jam per detik',
    time: '08.42 WIB',
    severity: 'PERINGATAN',
    scoreDelta: -2,
  },
  {
    id: 'ECO-0831',
    category: 'tikungan',
    typeLabel: 'Tikungan tajam',
    driver: 'Budi Santoso',
    plate: 'B 9123 UT',
    location: 'Rest Area KM 57',
    detail: 'Belokan 38° @ 47 km/jam',
    time: '08.31 WIB',
    severity: 'PERINGATAN',
    scoreDelta: -2,
  },
  {
    id: 'ECO-0817',
    category: 'overspeed',
    typeLabel: 'Overspeed',
    driver: 'Andi Wijaya',
    plate: 'B 2109 RF',
    location: 'Pool Utama — Jl. Raya Bogor',
    detail: '74 km/jam · batas 60',
    time: '08.17 WIB',
    severity: 'PERINGATAN',
    scoreDelta: -3,
  },
  {
    id: 'ECO-0802',
    category: 'pengereman',
    typeLabel: 'Pengereman mendadak',
    driver: 'Dewi Lestari',
    plate: 'B 3310 PQ',
    location: 'Depo Utara — Gerbang masuk',
    detail: '45 → 18 km/jam',
    time: '08.02 WIB',
    severity: 'RINGAN',
    scoreDelta: -1,
  },
]

export type EcoTrendPoint = {
  date: string
  label: string
  total: number
  overspeed: number
  pengereman: number
  akselerasi: number
  tikungan: number
}

export type EcoDriverRank = {
  driver: string
  plate: string
  violations: number
  kritis: number
  score: number
  avatar_url?: string | null
}

export type EcoMapPoint = {
  lat: number
  lng: number
  category: EcoCategoryKey
  severity: EcoSeverity
  driver: string
  plate: string
  location: string
  detail: string
  time: string
}

const MONTH_ABBR_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const DEMO_TREND_PATTERN: Omit<EcoTrendPoint, 'date' | 'label' | 'total'>[] = [
  { overspeed: 9, pengereman: 5, akselerasi: 3, tikungan: 2 },
  { overspeed: 12, pengereman: 4, akselerasi: 2, tikungan: 3 },
  { overspeed: 7, pengereman: 6, akselerasi: 4, tikungan: 1 },
  { overspeed: 15, pengereman: 3, akselerasi: 3, tikungan: 4 },
  { overspeed: 11, pengereman: 7, akselerasi: 2, tikungan: 2 },
  { overspeed: 8, pengereman: 4, akselerasi: 5, tikungan: 3 },
  { overspeed: 13, pengereman: 5, akselerasi: 3, tikungan: 2 },
]

export function ecoTrendDemo(days: number): EcoTrendPoint[] {
  const points: EcoTrendPoint[] = []
  const end = new Date(Date.UTC(2026, 11, 15))
  for (let i = 0; i < days; i += 1) {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - (days - 1 - i))
    const seg = DEMO_TREND_PATTERN[(i * 2 + 1) % DEMO_TREND_PATTERN.length]
    points.push({
      date: d.toISOString().slice(0, 10),
      label: `${String(d.getUTCDate()).padStart(2, '0')} ${MONTH_ABBR_ID[d.getUTCMonth()]}`,
      total: seg.overspeed + seg.pengereman + seg.akselerasi + seg.tikungan,
      ...seg,
    })
  }
  return points
}

export const ecoTopDriversDemo: EcoDriverRank[] = [
  { driver: 'Budi Santoso', plate: 'B 9123 UT', violations: 18, kritis: 5, score: 41 },
  { driver: 'Agus Prasetyo', plate: 'B 7822 KJ', violations: 15, kritis: 4, score: 36 },
  { driver: 'Rudi Hartono', plate: 'B 4451 TX', violations: 12, kritis: 2, score: 25 },
  { driver: 'Andi Wijaya', plate: 'B 2109 RF', violations: 9, kritis: 1, score: 18 },
  { driver: 'Dewi Lestari', plate: 'B 3310 PQ', violations: 7, kritis: 1, score: 13 },
]

export const ecoSafestDriversDemo: EcoDriverRank[] = [
  { driver: 'Sari Wulandari', plate: 'B 1188 TU', violations: 0, kritis: 0, score: 0 },
  { driver: 'Joko Prasetyo', plate: 'B 2045 KI', violations: 0, kritis: 0, score: 0 },
  { driver: 'Maya Anggraini', plate: 'B 6671 SA', violations: 0, kritis: 0, score: 0 },
  { driver: 'Rizki Ramadhan', plate: 'B 3390 DE', violations: 0, kritis: 0, score: 0 },
  { driver: 'Fitri Handayani', plate: 'B 7754 MA', violations: 0, kritis: 0, score: 0 },
]

export const ecoMapPointsDemo: EcoMapPoint[] = [
  { lat: -6.1366, lng: 106.8798, category: 'overspeed', severity: 'KRITIS', driver: 'Budi Santoso', plate: 'B 9123 UT', location: 'Gudang A', detail: '88 km/jam', time: '09 Des · 09:12 WIB' },
  { lat: -6.2062, lng: 106.9007, category: 'pengereman', severity: 'PERINGATAN', driver: 'Agus Prasetyo', plate: 'B 7822 KJ', location: 'Jakarta Timur', detail: '52 → 21 km/jam', time: '09 Des · 08:55 WIB' },
  { lat: -6.333, lng: 107.133, category: 'akselerasi', severity: 'PERINGATAN', driver: 'Rudi Hartono', plate: 'B 4451 TX', location: 'Cikarang', detail: '+9 km/jam/detik', time: '09 Des · 08:42 WIB' },
  { lat: -6.245, lng: 106.85, category: 'tikungan', severity: 'RINGAN', driver: 'Andi Wijaya', plate: 'B 2109 RF', location: 'Pool Utama', detail: 'Belokan tajam', time: '09 Des · 08:17 WIB' },
  { lat: -6.97, lng: 107.63, category: 'overspeed', severity: 'KRITIS', driver: 'Dewi Lestari', plate: 'B 3310 PQ', location: 'Tol Padaleunyi', detail: '95 km/jam', time: '08 Des · 21:03 WIB' },
]

export type PlanningKpi = {
  total_ritase: number
  armada_beroperasi: number
  driver_bertugas: number
  ontime_pct: number
  late_count: number
  avg_late_minutes: number
  avg_deviation: number
}

export type PlanningTrendPoint = {
  date: string
  label: string
  total: number
  planned: number
  actual_out: number
  ontime_departure: number
  late_departure: number
  armada_aktif: number
  driver_bertugas: number
}

export type PlanningTripRow = {
  id: string
  tanggal: string
  nopol: string
  driver: string
  shift: string
  ritase: string
  tujuan: string
  pdc_muat: string
  area: string
  plan_dccp: string | null
  actual_outpool: string | null
  deviasi_menit: number | null
  status: string
  total_count?: number
}

export const planningKpiDemo: PlanningKpi = {
  total_ritase: 2980,
  armada_beroperasi: 91,
  driver_bertugas: 148,
  ontime_pct: 82.4,
  late_count: 447,
  avg_late_minutes: 38,
  avg_deviation: -96,
}

const PLANNING_TREND_PATTERN: Omit<PlanningTrendPoint, 'date' | 'label'>[] = [
  { total: 118, planned: 118, actual_out: 112, ontime_departure: 94, late_departure: 18, armada_aktif: 88, driver_bertugas: 132 },
  { total: 104, planned: 104, actual_out: 101, ontime_departure: 85, late_departure: 16, armada_aktif: 81, driver_bertugas: 121 },
  { total: 126, planned: 126, actual_out: 119, ontime_departure: 101, late_departure: 18, armada_aktif: 90, driver_bertugas: 138 },
  { total: 96, planned: 96, actual_out: 90, ontime_departure: 74, late_departure: 16, armada_aktif: 76, driver_bertugas: 112 },
  { total: 110, planned: 110, actual_out: 106, ontime_departure: 89, late_departure: 17, armada_aktif: 85, driver_bertugas: 127 },
]

export function planningTrendDemo(days: number): PlanningTrendPoint[] {
  const points: PlanningTrendPoint[] = []
  const end = new Date(Date.UTC(2026, 11, 15))
  for (let i = 0; i < days; i += 1) {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - (days - 1 - i))
    const seg = PLANNING_TREND_PATTERN[(i * 2 + 1) % PLANNING_TREND_PATTERN.length]
    points.push({
      date: d.toISOString().slice(0, 10),
      label: `${String(d.getUTCDate()).padStart(2, '0')} ${MONTH_ABBR_ID[d.getUTCMonth()]}`,
      ...seg,
    })
  }
  return points
}

export const planningTujuanDemo = [
  { tujuan: 'IKT', total: 738 },
  { tujuan: 'PTB', total: 512 },
  { tujuan: 'DOMESTIK', total: 388 },
  { tujuan: 'EKY', total: 301 },
  { tujuan: 'PATIMBAN', total: 214 },
  { tujuan: 'TPT', total: 167 },
  { tujuan: 'NCBT', total: 149 },
  { tujuan: 'SCY', total: 121 },
]

export const planningRitaseDemo = [
  { ritase: 'RIT 1', total: 1420 },
  { ritase: 'RIT 2', total: 864 },
  { ritase: 'RIT 3', total: 289 },
  { ritase: 'RIT 4', total: 158 },
  { ritase: 'RIT 5', total: 74 },
  { ritase: 'RIT 6', total: 61 },
  { ritase: 'RIT 7', total: 58 },
  { ritase: 'RIT 8', total: 56 },
]

export const planningHourlyDemo = Array.from({ length: 24 }, (_, jam) => ({
  jam,
  total: [4, 2, 1, 1, 3, 18, 44, 38, 12, 8, 14, 22, 26, 18, 12, 16, 24, 19, 9, 6, 5, 4, 3, 2][jam],
}))

export const planningTopArmadaDemo = [
  { nopol: 'B 9569 KEH', total: 216, drivers: 9, ontime_pct: 81.2 },
  { nopol: 'B 9123 UT', total: 148, drivers: 6, ontime_pct: 88.4 },
  { nopol: 'B 7822 KJ', total: 132, drivers: 5, ontime_pct: 79.6 },
  { nopol: 'B 4451 TX', total: 118, drivers: 7, ontime_pct: 84.1 },
  { nopol: 'B 2109 RF', total: 104, drivers: 4, ontime_pct: 90.2 },
]

export const planningTopDriversDemo = [
  { driver_id: 'demo-1', driver: 'Budi Santoso', total: 64, ontime_pct: 87.5 },
  { driver_id: 'demo-2', driver: 'Agus Prasetyo', total: 58, ontime_pct: 82.1 },
  { driver_id: 'demo-3', driver: 'Rudi Hartono', total: 51, ontime_pct: 90.4 },
  { driver_id: 'demo-4', driver: 'Andi Wijaya', total: 44, ontime_pct: 79.8 },
  { driver_id: 'demo-5', driver: 'Dewi Lestari', total: 39, ontime_pct: 85.7 },
]

export const planningTripsDemo: PlanningTripRow[] = [
  { id: 'TRP-DEMO-1', tanggal: '2026-12-15', nopol: 'B 9569 KEH', driver: 'Budi Santoso', shift: 'DAY SHIFT', ritase: 'RIT 1', tujuan: 'IKT', pdc_muat: 'EKY', area: 'JBK', plan_dccp: '06:00:00', actual_outpool: '05:42:00', deviasi_menit: -18, status: 'ONTIME' },
  { id: 'TRP-DEMO-2', tanggal: '2026-12-15', nopol: 'B 9123 UT', driver: 'Agus Prasetyo', shift: 'DAY SHIFT', ritase: 'RIT 2', tujuan: 'PTB', pdc_muat: 'EKY', area: 'JBK', plan_dccp: '09:30:00', actual_outpool: '10:14:00', deviasi_menit: 44, status: 'LATE' },
  { id: 'TRP-DEMO-3', tanggal: '2026-12-15', nopol: 'B 7822 KJ', driver: 'Rudi Hartono', shift: 'NIGHT SHIFT', ritase: 'RIT 1', tujuan: 'PATIMBAN', pdc_muat: 'SCY', area: 'TMMIN', plan_dccp: '22:00:00', actual_outpool: null, deviasi_menit: null, status: 'MENUNGGU' },
  { id: 'TRP-DEMO-4', tanggal: '2026-12-14', nopol: 'B 4451 TX', driver: 'Andi Wijaya', shift: 'DAY SHIFT', ritase: 'RIT 3', tujuan: 'DOMESTIK', pdc_muat: 'EKY', area: 'JBK', plan_dccp: '13:15:00', actual_outpool: '13:05:00', deviasi_menit: -10, status: 'ONTIME' },
]

/* ------------------------------------------------------------------ */
/* Leadtime page + Journal Trip (tabel leadtimes / trips)              */
/* ------------------------------------------------------------------ */

export type LtProcessKey = 'OUTPOOL' | 'IN_PDC' | 'DELIVERY' | 'BACKTOPOOL'

export type LtProcessRow = {
  process: string
  planned: number
  actual_count: number
  evaluated: number
  ontime_count: number
  delay_count: number
  advance_count: number
  avg_deviation: number | null
  median_deviation: number | null
  avg_plan_min: number | null
  avg_actual_min: number | null
}

export type LtReasonRow = { process: string; reason: string; total: number }

export type LeadtimeDailyPoint = {
  bucket: string
  label: string
  trips: number
  ontime_count: number
  advance_count: number
  delay_count: number
}

export type LtTripRow = {
  id: string
  tanggal: string
  area: string
  nopol: string
  driver: string
  shift: string
  ritase: string
  pdc_muat: string
  pdc_bongkar: string
  outpool_plan: string | null
  outpool_actual: string | null
  dev_outpool: number | null
  inpdc_plan: string | null
  inpdc_actual: string | null
  dev_inpdc: number | null
  delivery_plan: string | null
  delivery_actual: string | null
  dev_delivery: number | null
  btp_plan: string | null
  btp_actual: string | null
  dev_btp: number | null
  eval_outpool: string | null
  eval_delivery: string | null
  eval_btp: string | null
  rd_outpool: string | null
  rd_inpdc: string | null
  rd_delivery: string | null
  rd_btp: string | null
  keterangan: string
  total_count?: number
}

export type LtFleetPlanningRow = { area: string; planned: number; delivered: number }

export type JournalVehicleRow = {
  nopol: string
  driver_id: string | null
  driver: string
  trip_count: number
  last_tanggal: string
  last_status: string
  avatar_url?: string | null
  total_trips?: number
}

export type JournalTripRow = {
  id: string
  tanggal: string
  nopol: string
  driver: string
  driver_id: string | null
  shift: string
  ritase: string
  area: string
  pdc_muat: string
  pdc_bongkar: string
  plan_dccp: string | null
  actual_outpool: string | null
  dev_outpool: number | null
  actual_in_pdc: string | null
  actual_out_pdc: string | null
  loading_minutes: number | null
  plan_unloading: string | null
  actual_unloading: string | null
  dev_unloading: number | null
  status: string
  driver_avatar?: string | null
  total_count?: number
}

export type DashboardSummary = {
  ref_date: string
  total_armada: number
  armada_beroperasi: number
  driver_bertugas: number
  trip_total: number
  trip_selesai: number
  trip_aktif: number
  trip_menunggu: number
  trip_late: number
  tenko_ready: number
  tenko_restricted: number
  tenko_total: number
}

export type DashboardTenkoRow = {
  id: string
  tanggal: string
  waktu: string | null
  driver: string
  nopol: string
  shift: string
  area: string
  status: string
  fail_reason: string
  rute: string
}

export type TenkoKpi = {
  total: number
  abnormal_tensi: number
  abnormal_suhu: number
  alkohol_n: number
  abnormal_denyut: number
  tidak_layak: number
  perhatian: number
  layak: number
  avg_sistolik: number | null
  avg_diastolik: number | null
}

export type TenkoTrendPoint = {
  bucket: string
  label: string
  total: number
  abn_tensi: number
  abn_suhu: number
  alkohol_n: number
  abn_denyut: number
  abn_tidur: number
  abn_fatigue: number
  abn_mata: number
  avg_sistolik: number | null
  avg_diastolik: number | null
  avg_suhu: number | null
  avg_alkohol: number | null
  avg_denyut: number | null
  avg_tidur: number | null
}

export type TenkoCauseRow = { kategori: string; total: number }

export type Co2Summary = {
  ritase: number
  co2_aktual_kg: number
  co2_bekasi_kg: number
  co2_karawang_kg: number
  ref_date: string
}

export type Co2TrendPoint = {
  bucket: string
  label: string
  ritase: number
  co2_bekasi_kg: number
  co2_karawang_kg: number
}

export const co2SummaryDemo: Co2Summary = {
  ritase: 19012,
  co2_aktual_kg: 3021389,
  co2_bekasi_kg: 3717389,
  co2_karawang_kg: 2802801,
  ref_date: '2026-12-16',
}

/** Seri demo tren CO2 deterministik per granularitas (Harian/Mingguan/Bulanan/Kuartal). */
export function co2TrendDemo(start: string, end: string, granularity: string): Co2TrendPoint[] {
  const stepMs =
    granularity === 'daily' ? 86_400_000 : granularity === 'weekly' ? 604_800_000 : granularity === 'quarterly' ? 7_776_000_000 : 2_592_000_000
  const startMs = Date.parse(`${start}T00:00:00Z`)
  const endMs = Date.parse(`${end}T00:00:00Z`)
  const fmt =
    granularity === 'monthly'
      ? (ms: number) => new Date(ms).toLocaleDateString('id-ID', { month: 'short', year: '2-digit', timeZone: 'UTC' })
      : granularity === 'quarterly'
        ? (ms: number) => {
            const d = new Date(ms)
            return `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${String(d.getUTCFullYear()).slice(2)}`
          }
        : (ms: number) => new Date(ms).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' })
  const points: Co2TrendPoint[] = []
  for (let ms = startMs, i = 0; ms <= endMs && i < 80; ms += stepMs, i += 1) {
    const baseRitase = granularity === 'daily' ? 16 : granularity === 'weekly' ? 110 : granularity === 'quarterly' ? 1400 : 470
    const ritase = baseRitase + ((i * 37) % Math.max(1, Math.round(baseRitase * 0.35)))
    const bekasi = Math.round(ritase * (190 + ((i * 11) % 40)))
    points.push({
      bucket: new Date(ms).toISOString().slice(0, 10),
      label: fmt(ms),
      ritase,
      co2_bekasi_kg: bekasi,
      co2_karawang_kg: Math.round(bekasi * 0.75),
    })
  }
  return points
}

export type TenkoCauseDriverRow = {
  driver_id: string
  driver_name: string
  avatar: string | null
  is_assistant: boolean
  nopol: string
  area: string
  findings: number
  latest_tanggal: string
  last_sistolik: number | null
  last_diastolik: number | null
  last_suhu: number | null
}

export type TenkoParetoRow = { kategori: string; total: number }
export type TenkoStatusRow = { hasil: string; total: number }

export type TenkoCheckRow = {
  src: string
  tanggal: string
  driver_name: string
  is_assistant: boolean
  nopol: string
  area: string
  customer: string
  shift: string
  rute: string
  sistolik: number | null
  diastolik: number | null
  denyut: number | null
  suhu: number | null
  alkohol: number | null
  spo2: number | null
  mata: string
  fatigue: string
  status_raw: string | null
  fail_reason: string
  hasil: string
  tidur: number | null
  avatar?: string | null
  total_count?: number
}

export const tenkoKpiDemo: TenkoKpi = {
  total: 286,
  abnormal_tensi: 74,
  abnormal_suhu: 0,
  alkohol_n: 0,
  abnormal_denyut: 3,
  tidak_layak: 4,
  perhatian: 71,
  layak: 211,
  avg_sistolik: 121.4,
  avg_diastolik: 79.8,
}

export const tenkoParetoDemo: TenkoParetoRow[] = [
  { kategori: 'Tensi abnormal', total: 74 },
  { kategori: 'Hipertensi (catatan)', total: 9 },
  { kategori: 'APD belum lengkap', total: 6 },
  { kategori: 'Denyut abnormal', total: 3 },
  { kategori: 'Dokumen belum lengkap', total: 1 },
]

export const tenkoStatusDemo: TenkoStatusRow[] = [
  { hasil: 'OK', total: 211 },
  { hasil: 'FIT_WITH_RESTRICTION', total: 71 },
  { hasil: 'NG', total: 4 },
]

export const tenkoCausesDemo: TenkoCauseRow[] = [
  { kategori: 'Tensi tinggi', total: 68 },
  { kategori: 'Hipertensi berat', total: 6 },
  { kategori: 'Denyut tinggi', total: 3 },
  { kategori: 'Tidur kurang (<6 jam)', total: 1 },
]

export function tenkoTrendDemo(start: string, end: string): TenkoTrendPoint[] {
  const startMs = Date.parse(`${start}T00:00:00Z`)
  const endMs = Date.parse(`${end}T00:00:00Z`)
  const days = Math.max(1, Math.min(62, Math.round((endMs - startMs) / 86_400_000) + 1))
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' })
  return Array.from({ length: days }, (_, i) => {
    const ms = startMs + i * 86_400_000
    const total = 18 + ((i * 7) % 11)
    const abn = Math.round(total * (0.18 + ((i * 3) % 5) * 0.03))
    return {
      bucket: new Date(ms).toISOString().slice(0, 10),
      label: fmt(ms),
      total,
      abn_tensi: abn,
      abn_suhu: 0,
      alkohol_n: 0,
      abn_denyut: i % 9 === 0 ? 1 : 0,
      abn_tidur: i % 13 === 0 ? 1 : 0,
      abn_fatigue: 0,
      abn_mata: 0,
      avg_tidur: 7.4 + ((i * 2) % 5) * 0.2,
      avg_sistolik: 118 + ((i * 5) % 9),
      avg_diastolik: 77 + ((i * 3) % 6),
      avg_suhu: 36.1 + ((i % 4) * 0.1),
      avg_alkohol: 0,
      avg_denyut: 74 + ((i * 4) % 10),
    }
  })
}

export const tenkoChecksDemo: TenkoCheckRow[] = [
  { src: 'web', tanggal: '2026-12-15', driver_name: 'Budi Santoso', is_assistant: false, nopol: 'B 9123 UT', area: 'JBK', customer: 'TAM', shift: 'DAY SHIFT', rute: 'KCY-IKT', sistolik: 150, diastolik: 95, denyut: 88, suhu: 36.4, alkohol: 0, spo2: 98, mata: 'OK', fatigue: 'OK', status_raw: 'RESTRICTED', fail_reason: 'Hipertensi', hasil: 'NG', tidur: 7 },
  { src: 'web', tanggal: '2026-12-15', driver_name: 'Agus Prasetyo', is_assistant: false, nopol: 'B 7822 KJ', area: 'TMMIN', customer: 'TAM', shift: 'DAY SHIFT', rute: 'KCY-PTB', sistolik: 124, diastolik: 80, denyut: 76, suhu: 36.2, alkohol: 0, spo2: 99, mata: 'OK', fatigue: 'OK', status_raw: 'READY', fail_reason: '', hasil: 'OK', tidur: 8 },
  { src: 'web', tanggal: '2026-12-14', driver_name: 'Rudi Hartono', is_assistant: true, nopol: 'B 4451 TX', area: 'JBK', customer: 'YAMAHA', shift: 'NIGHT SHIFT', rute: 'IKT-IMPORT', sistolik: 136, diastolik: 88, denyut: 92, suhu: 36.8, alkohol: 0, spo2: 97, mata: 'OK', fatigue: 'OK', status_raw: 'READY', fail_reason: '', hasil: 'FIT_WITH_RESTRICTION', tidur: 6 },
  { src: 'sheet', tanggal: '2026-12-14', driver_name: 'Andi Wijaya', is_assistant: false, nopol: 'B 2109 RF', area: 'KARAWANG', customer: 'TOYOTA', shift: '', rute: '—', sistolik: 118, diastolik: 76, denyut: 72, suhu: 36.0, alkohol: 0, spo2: null, mata: 'OK', fatigue: 'NORMAL', status_raw: null, fail_reason: '', hasil: 'OK', tidur: 8 },
  { src: 'web', tanggal: '2026-12-13', driver_name: 'Dewi Lestari', is_assistant: false, nopol: 'B 9039 KEI', area: 'NGORO', customer: 'BYD', shift: 'DAY SHIFT', rute: 'NKRW-MJKT', sistolik: 141, diastolik: 90, denyut: 98, suhu: 36.6, alkohol: 0, spo2: 96, mata: 'OK', fatigue: 'OK', status_raw: 'READY', fail_reason: '', hasil: 'FIT_WITH_RESTRICTION', tidur: 6 },
  { src: 'web', tanggal: '2026-12-12', driver_name: 'Sutrisno', is_assistant: true, nopol: 'B 9332 KEI', area: 'TMMIN', customer: 'TAM', shift: 'DAY SHIFT', rute: 'KCY-IKT', sistolik: 112, diastolik: 74, denyut: 80, suhu: 37.8, alkohol: 0, spo2: 98, mata: 'OK', fatigue: 'OK', status_raw: 'PENDING', fail_reason: 'APD belum lengkap (Helm)', hasil: 'FIT_WITH_RESTRICTION', tidur: 7 },
]

export const LT_PROCESS_LABEL: Record<LtProcessKey, string> = {
  OUTPOOL: 'Outpool',
  IN_PDC: 'In PDC',
  DELIVERY: 'Delivery',
  BACKTOPOOL: 'Back to Pool',
}

export const LT_AREAS_DEMO = ['TMMIN', 'JBK', 'ADM', 'NGORO', 'SINGLE CARRIER']

function demoClock(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`
}

function demoDev(seed: number): number {
  return ((seed * 37 + 11) % 121) - 38
}

const LT_DEMO_DRIVERS = ['Budi Santoso', 'Agus Prasetyo', 'Rudi Hartono', 'Andi Wijaya', 'Dewi Lestari', 'Sutrisno', 'Edi Muhlasin']
const LT_DEMO_REASONS: Record<string, string[]> = {
  OUTPOOL: ['Macet', 'Menunggu Antrian Solar', 'Perbaikan Armada', 'Driver Terlambat'],
  IN_PDC: ['Macet', 'Menunggu Antrian Stall', 'Menunggu Antrian Solar'],
  DELIVERY: ['Macet', 'Menunggu Antrian Solar', 'Terlalu Lama Beristirahat'],
  BACKTOPOOL: ['Macet', 'Menunggu Antrian Solar', 'Terlalu Lama Beristirahat'],
}

/** Baris demo deterministik (pola tanggal mengikuti era demo aplikasi). */
export const leadtimeTripsDemo: LtTripRow[] = Array.from({ length: 90 }, (_, i) => {
  const end = new Date(Date.UTC(2026, 11, 15))
  const d = new Date(end)
  d.setUTCDate(end.getUTCDate() - (i % 30))
  const tanggal = d.toISOString().slice(0, 10)
  const outpoolPlan = 360 + (i % 6) * 120
  const devOut = demoDev(i + 1)
  const outpoolActual = outpoolPlan + devOut
  const inpdcActual = outpoolActual + 95 + (i % 4) * 15
  const devInpdc = demoDev(i + 40)
  const inpdcPlan = inpdcActual - devInpdc
  const deliveryPlan = outpoolPlan + 300
  const devDelivery = demoDev(i + 80)
  const deliveryActual = deliveryPlan + devDelivery
  const btpPlan = deliveryPlan + 210
  const devBtp = demoDev(i + 120)
  const btpActual = btpPlan + devBtp
  const reasonFor = (process: string, dev: number) =>
    dev > 15 ? LT_DEMO_REASONS[process][i % LT_DEMO_REASONS[process].length] : null
  const evalFor = (dev: number) => (i % 9 === 8 ? null : dev <= 15 ? 'OnTime' : 'Delay')
  return {
    id: `LT-DEMO-${i + 1}`,
    tanggal,
    area: LT_AREAS_DEMO[i % LT_AREAS_DEMO.length],
    nopol: `B 9${100 + (i % 40) * 7} KE${['H', 'I', 'H', 'K', 'I'][i % 5]}`,
    driver: LT_DEMO_DRIVERS[i % LT_DEMO_DRIVERS.length],
    shift: i % 5 === 4 ? 'NIGHT SHIFT' : 'DAY SHIFT',
    ritase: `RIT ${(i % 3) + 1}`,
    pdc_muat: ['EKY', 'KCY', 'SCY', 'PTB'][i % 4],
    pdc_bongkar: ['IKT', 'PTB', 'EKY', 'NCBT'][i % 4],
    outpool_plan: demoClock(outpoolPlan),
    outpool_actual: demoClock(outpoolActual),
    dev_outpool: devOut,
    inpdc_plan: demoClock(inpdcPlan),
    inpdc_actual: demoClock(inpdcActual),
    dev_inpdc: devInpdc,
    delivery_plan: demoClock(deliveryPlan),
    delivery_actual: demoClock(deliveryActual),
    dev_delivery: devDelivery,
    btp_plan: demoClock(btpPlan),
    btp_actual: demoClock(btpActual),
    dev_btp: devBtp,
    eval_outpool: evalFor(devOut),
    eval_delivery: evalFor(devDelivery),
    eval_btp: evalFor(devBtp),
    rd_outpool: reasonFor('OUTPOOL', devOut),
    rd_inpdc: reasonFor('IN_PDC', devInpdc),
    rd_delivery: reasonFor('DELIVERY', devDelivery),
    rd_btp: reasonFor('BACKTOPOOL', devBtp),
    keterangan: '',
  }
})

export function journalTripsDemo(): JournalTripRow[] {
  return leadtimeTripsDemo.map((r) => ({
    id: r.id,
    tanggal: r.tanggal,
    nopol: r.nopol,
    driver: r.driver,
    driver_id: null,
    shift: r.shift,
    ritase: r.ritase,
    area: r.area,
    pdc_muat: r.pdc_muat,
    pdc_bongkar: r.pdc_bongkar,
    plan_dccp: r.outpool_plan,
    actual_outpool: r.outpool_actual,
    dev_outpool: r.dev_outpool,
    actual_in_pdc: r.inpdc_actual,
    // Out PDC = In PDC + dwell loading 40 mnt (demo)
    actual_out_pdc: r.inpdc_actual
      ? demoClock(Number(r.inpdc_actual.slice(0, 2)) * 60 + Number(r.inpdc_actual.slice(3, 5)) + 40)
      : null,
    loading_minutes: 40,
    plan_unloading: r.delivery_plan,
    actual_unloading: r.delivery_actual,
    dev_unloading: r.dev_delivery,
    status: 'SELESAI',
  }))
}

/** Trip terbaru untuk dashboard (demo): tanggal & jam rencana terbaru dulu. */
export function dashboardTripsDemo(): JournalTripRow[] {
  return [...journalTripsDemo()].sort(
    (a, b) => b.tanggal.localeCompare(a.tanggal) || (b.plan_dccp ?? '').localeCompare(a.plan_dccp ?? ''),
  )
}

/** Ringkasan dashboard demo dihitung dari trip demo pada tanggal terbarunya. */
export function dashboardSummaryDemo(): DashboardSummary {
  const rows = journalTripsDemo()
  const refDate = rows.reduce((max, r) => (r.tanggal > max ? r.tanggal : max), rows[0]?.tanggal ?? '')
  const refRows = rows.filter((r) => r.tanggal === refDate)
  return {
    ref_date: refDate,
    total_armada: new Set(rows.map((r) => r.nopol).filter(Boolean)).size,
    armada_beroperasi: new Set(refRows.map((r) => r.nopol).filter(Boolean)).size,
    driver_bertugas: new Set(refRows.map((r) => r.driver).filter(Boolean)).size,
    trip_total: refRows.length,
    trip_selesai: refRows.filter((r) => r.status === 'SELESAI').length,
    trip_aktif: refRows.filter((r) => r.status === 'BERANGKAT' || r.status === 'LOADING' || r.status === 'DI_TUJUAN').length,
    trip_menunggu: refRows.filter((r) => r.status === 'MENUNGGU').length,
    trip_late: refRows.filter((r) => (r.dev_outpool ?? -1) > 15).length,
    tenko_ready: dashboardTenkoDemo.filter((r) => r.tanggal === refDate && r.status === 'READY').length,
    tenko_restricted: dashboardTenkoDemo.filter(
      (r) => r.tanggal === refDate && (r.status === 'RESTRICTED' || r.status === 'BLOCKED'),
    ).length,
    tenko_total: dashboardTenkoDemo.filter((r) => r.tanggal === refDate).length,
  }
}

export const dashboardTenkoDemo: DashboardTenkoRow[] = [
  { id: 'TNK-DEMO-1', tanggal: '2026-12-15', waktu: '2026-12-15T09:10:00+07:00', driver: 'Budi Santoso', nopol: 'B 9123 UT', shift: 'DAY SHIFT', area: 'JBK', status: 'READY', fail_reason: '', rute: 'Gudang A — Toko Melati' },
  { id: 'TNK-DEMO-2', tanggal: '2026-12-15', waktu: '2026-12-15T08:52:00+07:00', driver: 'Rudi Hartono', nopol: 'B 4451 TX', shift: 'DAY SHIFT', area: 'JBK', status: 'RESTRICTED', fail_reason: 'APD belum lengkap (Helm)', rute: 'Gudang A — Pelabuhan' },
  { id: 'TNK-DEMO-3', tanggal: '2026-12-15', waktu: '2026-12-15T08:30:00+07:00', driver: 'Agus Prasetyo', nopol: 'B 7822 KJ', shift: 'DAY SHIFT', area: 'JBK', status: 'READY', fail_reason: '', rute: 'Pabrik Cikarang — Toko B' },
]

function clockToMin(value: string | null): number | null {
  if (!value) return null
  const parts = value.split(':').map(Number)
  return parts.length >= 2 && parts.every((n) => Number.isFinite(n)) ? parts[0] * 60 + parts[1] : null
}

function medianOf(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10
}

const LT_PROCESS_FIELDS: Record<LtProcessKey, { plan: keyof LtTripRow; actual: keyof LtTripRow; dev: keyof LtTripRow; evalKey: keyof LtTripRow; reason: keyof LtTripRow }> = {
  OUTPOOL: { plan: 'outpool_plan', actual: 'outpool_actual', dev: 'dev_outpool', evalKey: 'eval_outpool', reason: 'rd_outpool' },
  IN_PDC: { plan: 'inpdc_plan', actual: 'inpdc_actual', dev: 'dev_inpdc', evalKey: 'eval_delivery', reason: 'rd_inpdc' },
  DELIVERY: { plan: 'delivery_plan', actual: 'delivery_actual', dev: 'dev_delivery', evalKey: 'eval_delivery', reason: 'rd_delivery' },
  BACKTOPOOL: { plan: 'btp_plan', actual: 'btp_actual', dev: 'dev_btp', evalKey: 'eval_btp', reason: 'rd_btp' },
}

export function filterLtTripsDemo(start: string, end: string, area: string): LtTripRow[] {
  return leadtimeTripsDemo.filter(
    (r) => r.tanggal >= start && r.tanggal <= end && (area === 'semua' || r.area === area),
  )
}

export function computeLtProcessesDemo(rows: LtTripRow[]): LtProcessRow[] {
  return (Object.keys(LT_PROCESS_FIELDS) as LtProcessKey[]).map((process) => {
    const f = LT_PROCESS_FIELDS[process]
    const plans = rows.map((r) => clockToMin(r[f.plan] as string | null)).filter((v): v is number => v !== null)
    const actuals = rows.map((r) => clockToMin(r[f.actual] as string | null)).filter((v): v is number => v !== null)
    const devs = rows.map((r) => r[f.dev] as number | null).filter((v): v is number => v !== null)
    const evaluated = rows.filter((r) => r[f.plan] && r[f.actual]).length
    const ontime = rows.filter((r) => {
      const dev = r[f.dev] as number | null
      const ev = process === 'IN_PDC' ? null : (r[f.evalKey] as string | null)
      return r[f.plan] && r[f.actual] && (ev === 'OnTime' || ev === 'On Time' || (ev === null && dev !== null && dev >= -15 && dev <= 15))
    }).length
    const advance = rows.filter((r) => {
      const dev = r[f.dev] as number | null
      const ev = process === 'IN_PDC' ? null : (r[f.evalKey] as string | null)
      return r[f.plan] && r[f.actual] && (ev === 'Advance' || (ev === null && dev !== null && dev < -15))
    }).length
    const avg = (arr: number[]) => (arr.length ? Math.round((arr.reduce((s, v) => s + v, 0) / arr.length) * 10) / 10 : null)
    return {
      process,
      planned: plans.length,
      actual_count: actuals.length,
      evaluated,
      ontime_count: ontime,
      advance_count: advance,
      delay_count: Math.max(0, evaluated - ontime - advance),
      avg_deviation: avg(devs),
      median_deviation: medianOf(devs),
      avg_plan_min: plans.length ? Math.round(plans.reduce((s, v) => s + v, 0) / plans.length) : null,
      avg_actual_min: actuals.length ? Math.round(actuals.reduce((s, v) => s + v, 0) / actuals.length) : null,
    }
  })
}

export function computeLtReasonsDemo(rows: LtTripRow[]): LtReasonRow[] {
  const counts = new Map<string, number>()
  for (const r of rows) {
    for (const process of Object.keys(LT_PROCESS_FIELDS) as LtProcessKey[]) {
      const reason = r[LT_PROCESS_FIELDS[process].reason] as string | null
      if (reason) counts.set(`${process}|${reason}`, (counts.get(`${process}|${reason}`) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([k, total]) => {
      const [process, reason] = k.split('|')
      return { process, reason, total }
    })
    .sort((a, b) => a.process.localeCompare(b.process) || b.total - a.total)
}

export function computeLtTrendDemo(
  rows: LtTripRow[],
  start: string,
  end: string,
  process?: string,
): LeadtimeDailyPoint[] {
  const byDay = new Map<string, LtTripRow[]>()
  for (const r of rows) {
    const arr = byDay.get(r.tanggal) ?? []
    arr.push(r)
    byDay.set(r.tanggal, arr)
  }
  const processes: LtProcessKey[] = process && process !== 'semua'
    ? [process as LtProcessKey]
    : ['OUTPOOL', 'IN_PDC', 'DELIVERY', 'BACKTOPOOL']
  const points: LeadtimeDailyPoint[] = []
  const cursor = new Date(`${start}T00:00:00Z`)
  const last = new Date(`${end}T00:00:00Z`)
  while (cursor <= last) {
    const iso = cursor.toISOString().slice(0, 10)
    const dayRows = byDay.get(iso) ?? []
    let ontime = 0
    let advance = 0
    let delay = 0
    for (const row of dayRows) {
      for (const proc of processes) {
        const f = LT_PROCESS_FIELDS[proc]
        const dev = row[f.dev] as number | null
        const ev = proc === 'IN_PDC' ? null : (row[f.evalKey] as string | null)
        if (dev === null && !ev) continue
        if (ev === 'Advance' || (ev === null && dev !== null && dev < -15)) advance += 1
        else if (ev === 'Delay' || (ev === null && dev !== null && dev > 15)) delay += 1
        else ontime += 1
      }
    }
    if (dayRows.length > 0) {
      points.push({
        bucket: iso,
        label: `${String(cursor.getUTCDate()).padStart(2, '0')} ${MONTH_ABBR_ID[cursor.getUTCMonth()]}`,
        trips: dayRows.length,
        ontime_count: ontime,
        advance_count: advance,
        delay_count: delay,
      })
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return points
}

export function computeLtFleetPlanningDemo(rows: LtTripRow[]): LtFleetPlanningRow[] {
  const byArea = new Map<string, LtFleetPlanningRow>()
  for (const r of rows) {
    const cur = byArea.get(r.area) ?? { area: r.area, planned: 0, delivered: 0 }
    if (r.delivery_plan) cur.planned += 1
    if (r.delivery_plan && r.delivery_actual) cur.delivered += 1
    byArea.set(r.area, cur)
  }
  return [...byArea.values()].filter((r) => r.planned > 0).sort((a, b) => b.planned - a.planned)
}

export function groupJournalVehiclesDemo(rows: JournalTripRow[]): JournalVehicleRow[] {
  const groups = new Map<string, JournalVehicleRow & { _last: string }>()
  for (const r of rows) {
    const key = `${r.nopol}|${r.driver}`
    const cur = groups.get(key) ?? {
      nopol: r.nopol,
      driver_id: null,
      driver: r.driver,
      trip_count: 0,
      last_tanggal: r.tanggal,
      last_status: r.status,
      _last: r.tanggal,
    }
    cur.trip_count += 1
    if (r.tanggal >= cur._last) {
      cur._last = r.tanggal
      cur.last_tanggal = r.tanggal
      cur.last_status = r.status
    }
    groups.set(key, cur)
  }
  return [...groups.values()]
    .sort((a, b) => b.trip_count - a.trip_count)
    .map(({ _last, ...rest }) => ({ ...rest, total_trips: rows.length }))
}

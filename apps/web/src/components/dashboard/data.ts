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

import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ChevronRight, CornerUpRight, Gauge, Hand, Leaf, OctagonAlert, Search, Siren, X, Zap,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { DatePicker } from '@/components/ui/date-picker'
import { Reveal } from '@/components/ui/reveal'
import { DriverAvatar } from '@/components/ui/driver-avatar'
import { SelectMenu } from '@/components/ui/select-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { AlertLogTone } from '@/components/ui/alert-log'
import {
  ecoBreakdownData,
  type EcoCategory,
  type EcoCategoryKey,
  type EcoSeverity,
  type EcoTrendPoint,
} from './data'
import {
  useEcoFilterOptions,
  useEcoMapPoints,
  useEcoTopDrivers,
  useEcoTrend,
  useViolationLogs,
  type DriverRankMode,
  type EcoQueryParams,
  type ViolationFilter,
} from './hooks'

const EcoMap = React.lazy(() => import('./eco-map').then((m) => ({ default: m.EcoMap })))

type NotifyFn = (title: string, detail: string, tone?: AlertLogTone) => void

const CATEGORY_ICONS: Record<EcoCategoryKey, React.ElementType> = {
  pengereman: Hand,
  overspeed: Gauge,
  akselerasi: Zap,
  tikungan: CornerUpRight,
}

const CATEGORY_COLOR: Record<EcoCategoryKey, string> = Object.fromEntries(
  ecoBreakdownData.map((c) => [c.key, c.colorVar]),
) as Record<EcoCategoryKey, string>

const SEVERITY_BADGE: Record<EcoSeverity, 'danger' | 'warning' | 'info'> = {
  KRITIS: 'danger',
  PERINGATAN: 'warning',
  RINGAN: 'info',
}

type RangePreset = '7' | '14' | '30' | 'month' | 'custom'
type CategoryFilter = EcoCategoryKey | 'semua'

function todayLocal(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function toIsoLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function addDaysLocal(base: Date, delta: number): Date {
  const next = new Date(base)
  next.setDate(next.getDate() + delta)
  return next
}

function formatRangeDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

/* ------------------------------------------------------------------ */
/* Bar chart pelanggaran per hari (stacked per kategori)               */
/* ------------------------------------------------------------------ */

const CHART_W = 760
const CHART_H = 280
const CHART_PAD = { top: 16, right: 16, bottom: 38, left: 44 }

function TrendBarChart({
  points,
  activeCategory,
  onToggleCategory,
}: {
  points: EcoTrendPoint[]
  activeCategory: CategoryFilter
  onToggleCategory: (category: EcoCategoryKey) => void
}) {
  const prefersReducedMotion = useReducedMotion()
  const [hover, setHover] = React.useState<number | null>(null)
  const innerW = CHART_W - CHART_PAD.left - CHART_PAD.right
  const innerH = CHART_H - CHART_PAD.top - CHART_PAD.bottom
  const filteredTotalOf = (p: EcoTrendPoint) =>
    activeCategory === 'semua' ? p.total : Number(p[activeCategory]) || 0
  const maxTotal = Math.max(10, Math.ceil(Math.max(0, ...points.map(filteredTotalOf)) / 5) * 5)
  const band = innerW / Math.max(points.length, 1)
  const barW = Math.min(46, band * 0.62)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxTotal * f))
  const labelEvery = points.length > 31 ? 7 : points.length > 14 ? 3 : points.length > 7 ? 2 : 1

  const segments: { key: EcoCategoryKey; field: keyof EcoTrendPoint }[] = [
    { key: 'overspeed', field: 'overspeed' },
    { key: 'pengereman', field: 'pengereman' },
    { key: 'akselerasi', field: 'akselerasi' },
    { key: 'tikungan', field: 'tikungan' },
  ]
  const effectiveSegments =
    activeCategory === 'semua' ? segments : segments.filter((s) => s.key === activeCategory)

  const handleMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const relX = ((event.clientX - rect.left) / rect.width) * CHART_W
    const idx = Math.floor((relX - CHART_PAD.left) / band)
    setHover(Math.min(points.length - 1, Math.max(0, idx)))
  }

  const active = hover !== null ? points[hover] : null
  const activeCx = hover !== null ? CHART_PAD.left + band * (hover + 0.5) : 0

  return (
    <div className="fleetora-trend-chart" role="img" aria-label={`Bar chart pelanggaran per hari selama ${points.length} hari. Total tertinggi ${Math.max(0, ...points.map((p) => p.total))} event dalam sehari.`}>
      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        className="fleetora-trend-svg"
        preserveAspectRatio="none"
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => {
          const y = CHART_PAD.top + innerH - (t / maxTotal) * innerH
          return (
            <g key={t}>
              <line x1={CHART_PAD.left} x2={CHART_W - CHART_PAD.right} y1={y} y2={y} className="fleetora-chart-grid" />
              <text x={CHART_PAD.left - 10} y={y + 4} textAnchor="end" className="fleetora-chart-axis">{t}</text>
            </g>
          )
        })}
        {points.map((point, i) => {
          const cx = CHART_PAD.left + band * (i + 0.5)
          let acc = 0
          return (
            <motion.g
              key={point.date || i}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: hover === null || hover === i ? 1 : 0.4 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, delay: prefersReducedMotion ? 0 : i * 0.015 }}
            >
              {effectiveSegments.map((seg) => {
                const value = Number(point[seg.field]) || 0
                const h = (value / maxTotal) * innerH
                const y = CHART_PAD.top + innerH - acc - h
                acc += h
                if (h <= 0) return null
                return (
                  <rect
                    key={seg.key}
                    x={cx - barW / 2}
                    y={y + 0.75}
                    width={barW}
                    height={Math.max(h - 1.5, 1.5)}
                    rx={seg.key === 'tikungan' ? 4 : 1.5}
                    fill={CATEGORY_COLOR[seg.key]}
                    opacity={activeCategory === 'semua' || seg.key === activeCategory ? 0.92 : 0.15}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onToggleCategory(seg.key)}
                  />
                )
              })}
              {i % labelEvery === 0 && (
                <text x={cx} y={CHART_H - 12} textAnchor="middle" className="fleetora-chart-axis">{point.label}</text>
              )}
            </motion.g>
          )
        })}
        {hover !== null && (
          <line x1={activeCx} x2={activeCx} y1={CHART_PAD.top} y2={CHART_PAD.top + innerH} className="fleetora-chart-crosshair" />
        )}
      </svg>
      {active && (
        <div
          className="fleetora-chart-tooltip"
          style={{
            left: `${(activeCx / CHART_W) * 100}%`,
            top: '12%',
            transform: hover !== null && hover >= points.length - 3 ? 'translate(-112%, 0)' : 'translate(12%, 0)',
          }}
          role="status"
        >
          <b>{active.label}</b>
          <span>Total <strong>{filteredTotalOf(active)} event</strong></span>
          {effectiveSegments.map((seg) => (
            <span key={seg.key}>
              {ecoBreakdownData.find((c) => c.key === seg.key)?.label}
              <strong>{Number(active[seg.field])}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Donut persentase pelanggaran                                        */
/* ------------------------------------------------------------------ */

const DONUT_R = 76
const DONUT_CIRC = 2 * Math.PI * DONUT_R

function DonutChart({
  categories,
  activeCategory,
  onToggleCategory,
}: {
  categories: EcoCategory[]
  total: number
  activeCategory: CategoryFilter
  onToggleCategory: (category: EcoCategoryKey) => void
}) {
  const [active, setActive] = React.useState<number | null>(null)
  const sourceCategories =
    activeCategory === 'semua' ? categories : categories.filter((c) => c.key === activeCategory)
  const sourceTotal = sourceCategories.reduce((sum, c) => sum + c.count, 0)
  const totalSafe = sourceTotal > 0 ? sourceTotal : 1
  let acc = 0
  const segments = [...sourceCategories]
    .sort((a, b) => b.count - a.count)
    .map((c) => {
      const len = (c.count / totalSafe) * DONUT_CIRC
      const seg = { ...c, len, offset: acc, frac: c.count / totalSafe }
      acc += len
      return seg
    })
  const activeSeg = active !== null ? segments[active] : null

  return (
    <>
      <div className="fleetora-eco-donut-wrap">
        <svg viewBox="0 0 200 200" className="fleetora-eco-donut" role="img" aria-label={`Donut distribusi pelanggaran: ${segments.map((s) => `${s.label} ${s.count} event`).join(', ')}`}>
          <circle cx="100" cy="100" r={DONUT_R} className="fleetora-donut-track" />
          <g transform="rotate(-90 100 100)">
            {segments.map((s, i) =>
              s.len > 1 ? (
                <circle
                  key={s.key}
                  cx="100"
                  cy="100"
                  r={DONUT_R}
                  fill="none"
                  stroke={s.colorVar}
                  strokeWidth={active === i ? 30 : 24}
                  strokeDasharray={`${Math.max(s.len - 4, 2)} ${DONUT_CIRC - Math.max(s.len - 4, 2)}`}
                  strokeDashoffset={-s.offset}
                  className="fleetora-donut-seg"
                  opacity={
                    activeCategory !== 'semua' && s.key !== activeCategory
                      ? 0.2
                      : active === null || active === i
                        ? 1
                        : 0.35
                  }
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onClick={() => onToggleCategory(s.key)}
                />
              ) : null,
            )}
          </g>
        </svg>
        <div className="fleetora-donut-center" aria-hidden="true">
          <strong>{activeSeg ? activeSeg.count : sourceTotal}</strong>
          <span>{activeSeg ? 'event' : 'total pelanggaran'}</span>
          <small>{activeSeg ? `${(Math.round(activeSeg.frac * 1000) / 10).toLocaleString('id-ID')}% dari total` : 'periode terpilih'}</small>
        </div>
      </div>
      <ul className="fleetora-eco-legend" aria-label="Persentase pelanggaran per kategori">
        {segments.map((s, i) => (
          <li key={s.key}>
            <button
              type="button"
              className={active === i || s.key === activeCategory ? 'fleetora-eco-legend-row is-active' : 'fleetora-eco-legend-row'}
              style={activeCategory !== 'semua' && s.key !== activeCategory ? { opacity: 0.55 } : undefined}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => onToggleCategory(s.key)}
              aria-pressed={s.key === activeCategory}
              aria-label={`${s.label}: ${s.count} event, ${(Math.round(s.frac * 1000) / 10).toLocaleString('id-ID')} persen. Klik untuk memfilter ${s.label} saja`}
            >
              <span className="fleetora-eco-legend-dot" style={{ background: s.colorVar }} aria-hidden="true" />
              <span className="fleetora-eco-legend-label">
                <b>{s.label}</b>
                <small>{s.note}</small>
              </span>
              <span className="fleetora-eco-legend-value">
                <b>{s.count}</b>
                <small>{(Math.round(s.frac * 1000) / 10).toLocaleString('id-ID')}%</small>
              </span>
            </button>
            <Progress
              value={Math.round(s.frac * 100)}
              aria-label={`Proporsi ${s.label}`}
              indicatorClassName="[background:var(--eco-progress)]"
              style={{ height: 5, '--eco-progress': s.colorVar } as React.CSSProperties}
              className="fleetora-eco-progress"
            />
          </li>
        ))}
      </ul>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Ranking driver                                                      */
/* ------------------------------------------------------------------ */

function TopDriversCard({
  range,
  rangeLabel,
  activeCategory,
}: {
  range: EcoQueryParams
  rangeLabel: string
  activeCategory: CategoryFilter
}) {
  const [mode, setMode] = React.useState<DriverRankMode>('violators')
  const { drivers, live, loading } = useEcoTopDrivers(mode, { ...range, category: activeCategory })
  const max = Math.max(1, ...drivers.map((d) => d.violations))

  return (
    <Card className="fleetora-eco-card overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-[15px]">
            {mode === 'violators' ? 'Top 10 Pelanggar' : 'Driver Paling Aman'}
          </CardTitle>
          <CardDescription className="mt-1.5">
            {mode === 'violators'
              ? `Event terbanyak · ${rangeLabel}`
              : `Tanpa pelanggaran · ${rangeLabel}`}
          </CardDescription>
        </div>
        <Tabs value={mode} onValueChange={(v) => setMode(v as DriverRankMode)}>
          <TabsList aria-label="Mode ranking driver" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="violators">Pelanggar</TabsTrigger>
            <TabsTrigger value="safest">Paling aman</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="px-2 pb-3">
        <ul className="fleetora-eco-rank-list" aria-label="Ranking driver eco driving">
          {loading ? (
            <>
              {Array.from({ length: 5 }).map((_, i) => (
                <li key={i} style={{ padding: '12px 16px' }} aria-hidden="true">
                  <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: `${88 - i * 9}%` }} />
                  <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 8 }} />
                </li>
              ))}
            </>
          ) : (
            <>
          {drivers.map((driver, i) => (
            <li key={`${driver.driver}-${i}`}>
              <div className="fleetora-eco-rank-row">
                <span className={i === 0 && mode === 'violators' ? 'fleetora-eco-rank-badge is-first' : 'fleetora-eco-rank-badge'} aria-hidden="true">
                  {i + 1}
                </span>
                <span className="fleetora-eco-rank-main">
                  <b style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <DriverAvatar url={driver.avatar_url} name={driver.driver} size={26} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{driver.driver}</span>
                  </b>
                  <small>{driver.plate || '—'}{mode === 'violators' && driver.kritis > 0 ? ` · ${driver.kritis} kritis` : ''}</small>
                  {mode === 'violators' && (
                    <Progress
                      value={Math.round((driver.violations / max) * 100)}
                      aria-label={`Jumlah pelanggaran ${driver.driver}`}
                      indicatorClassName="[background:var(--eco-rank)]"
                      style={{ height: 5, '--eco-rank': i === 0 ? 'var(--danger)' : 'var(--accent)' } as React.CSSProperties}
                      className="fleetora-eco-rank-progress"
                    />
                  )}
                </span>
                <span className="fleetora-eco-rank-value">
                  {mode === 'violators' ? (
                    <>
                      <b>{driver.violations}</b>
                      <small>event</small>
                    </>
                  ) : (
                    <Badge variant="success">0 event</Badge>
                  )}
                </span>
              </div>
            </li>
          ))}
          {drivers.length === 0 && (
            <li className="fleetora-violations-empty">
              <b>Belum ada data ranking.</b>
              <small>Coba mode atau periode lain.</small>
            </li>
          )}
            </>
          )}
        </ul>
      </CardContent>
      <Separator />
      <div className="px-5 py-3">
        <p className="fleetora-violations-foot-note">
          {live ? `Periode ${rangeLabel} · WIB` : 'Database belum terhubung'}
        </p>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Violation logs                                                      */
/* ------------------------------------------------------------------ */

function ViolationLogsCard({
  onNotify,
  category,
  onCategoryChange,
  range,
}: {
  onNotify?: NotifyFn
  category: CategoryFilter
  onCategoryChange: (category: CategoryFilter) => void
  range: EcoQueryParams
}) {
  const [searchRaw, setSearchRaw] = React.useState('')
  const [search, setSearch] = React.useState('')
  const [severity, setSeverity] = React.useState<ViolationFilter>('semua')
  const { rows, totalFiltered, loading, loadMore } = useViolationLogs({ ...range, q: search, severity, category })

  React.useEffect(() => {
    const t = window.setTimeout(() => setSearch(searchRaw), 350)
    return () => window.clearTimeout(t)
  }, [searchRaw])

  return (
    <Card className="fleetora-violations-card overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-[15px]">Violation Logs</CardTitle>
          </div>
          <CardDescription className="mt-1.5">
            Seluruh kejadian pelanggaran tercatat · terbaru di atas · klik baris untuk detail singkat
          </CardDescription>
        </div>
        <Tabs value={severity} onValueChange={(v) => setSeverity(v as ViolationFilter)}>
          <TabsList aria-label="Filter tingkat pelanggaran" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="semua">Semua</TabsTrigger>
            <TabsTrigger value="KRITIS">Kritis</TabsTrigger>
            <TabsTrigger value="PERINGATAN">Peringatan</TabsTrigger>
            <TabsTrigger value="RINGAN">Ringan</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <div className="fleetora-eco-logs-controls">
        <label className="fleetora-search-field fleetora-eco-log-search">
          <Search size={14} aria-hidden="true" />
          <input
            value={searchRaw}
            onChange={(event) => setSearchRaw(event.target.value)}
            placeholder="Cari driver, plat, lokasi..."
            aria-label="Cari pelanggaran berdasarkan driver, plat, atau lokasi"
          />
        </label>
        <SelectMenu
          ariaLabel="Filter kategori pelanggaran"
          value={category}
          onChange={(v) => onCategoryChange(v as CategoryFilter)}
          options={[
            { value: 'semua', label: 'Semua kategori' },
            ...ecoBreakdownData.map((c) => ({ value: c.key, label: c.label })),
          ]}
          size="sm"
        />
      </div>

      <CardContent className="px-2 pb-2 sm:px-3">
        <div className="fleetora-violations-head" aria-hidden="true">
          <span className="fleetora-violations-head-label">Pelanggaran</span>
          <span className="is-detail">Rincian nilai</span>
          <span>Waktu</span>
          <span>Tingkat</span>
          <span>Skor</span>
          <span />
        </div>
        <ul className="fleetora-violations-list" aria-label="Log pelanggaran eco driving">
          {rows.map((v, i) => {
            const Icon = CATEGORY_ICONS[v.category]
            return (
              <motion.li
                key={`${v.id}-${i}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i, 10) * 0.03 }}
              >
                <button
                  type="button"
                  className="fleetora-violation-row"
                  onClick={() => onNotify?.(v.id, `${v.typeLabel} · ${v.driver} · ${v.detail} · ${v.time}`, v.severity === 'KRITIS' ? 'danger' : 'warning')}
                  aria-label={`Detail pelanggaran ${v.id}: ${v.typeLabel} oleh ${v.driver}`}
                >
                  <span className="fleetora-violation-icon" style={{ color: CATEGORY_COLOR[v.category] }} aria-hidden="true">
                    <Icon size={17} strokeWidth={1.9} />
                  </span>
                  <span className="fleetora-violation-main">
                    <b>{v.typeLabel}</b>
                    <small>{v.driver} · {v.plate}</small>
                    <em>{v.location} · {v.id}</em>
                  </span>
                  <span className="fleetora-violation-detail">{v.detail}</span>
                  <span className="fleetora-violation-time">{v.time}</span>
                  <span className="fleetora-violation-badge">
                    <Badge variant={SEVERITY_BADGE[v.severity]}>
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                      {v.severity}
                    </Badge>
                  </span>
                  <span className="fleetora-violation-score" aria-label={`Pengurangan skor ${v.scoreDelta}`}>{v.scoreDelta}</span>
                  <ChevronRight size={15} className="fleetora-violation-chevron" aria-hidden="true" />
                </button>
              </motion.li>
            )
          })}
          {!loading && rows.length === 0 && (
            <li className="fleetora-violations-empty">
              <Leaf size={18} aria-hidden="true" />
              <b>Tidak ada pelanggaran yang cocok dengan filter ini.</b>
              <small>Coba kata kunci atau kategori lain.</small>
            </li>
          )}
          {loading && rows.length === 0 && (
            <li className="fleetora-violations-empty"><b>Memuat violation logs…</b></li>
          )}
        </ul>
      </CardContent>

      <Separator />
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <p className="fleetora-violations-foot-note">
          Menampilkan <b>{rows.length}</b> dari <b>{totalFiltered.toLocaleString('id-ID')}</b> event hasil filter · WIB
        </p>
        <Button variant="secondary" size="sm" onClick={loadMore} disabled={loading || rows.length >= totalFiltered}>
          {loading ? 'Memuat…' : 'Muat lebih banyak'}
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Halaman Eco Driving                                                 */
/* ------------------------------------------------------------------ */

export function EcoDrivingPage({ onNotify }: { onNavigate?: (name: string) => void; onNotify?: NotifyFn }) {
  const prefersReducedMotion = useReducedMotion()
  const [preset, setPreset] = React.useState<RangePreset>('30')
  const [customStart, setCustomStart] = React.useState(() => toIsoLocal(addDaysLocal(todayLocal(), -29)))
  const [customEnd, setCustomEnd] = React.useState(() => toIsoLocal(todayLocal()))
  const [customer, setCustomer] = React.useState('semua')
  const [area, setArea] = React.useState('semua')
  const [activeCategory, setActiveCategory] = React.useState<CategoryFilter>('semua')
  const { customers, areas } = useEcoFilterOptions()

  const toggleCategory = React.useCallback((category: EcoCategoryKey) => {
    setActiveCategory((prev) => (prev === category ? 'semua' : category))
  }, [])

  const { rangeLabel, effectiveRange } = React.useMemo((): { rangeLabel: string; effectiveRange: EcoQueryParams } => {
    const today = todayLocal()
    let start: string
    let end = toIsoLocal(today)
    let label: string
    if (preset === 'month') {
      start = toIsoLocal(new Date(today.getFullYear(), today.getMonth(), 1))
      label = 'Bulan ini'
    } else if (preset === 'custom') {
      start = customStart && customStart <= customEnd ? customStart : customEnd
      end = customStart && customStart <= customEnd ? customEnd : customStart
      label = `${formatRangeDay(start)} – ${formatRangeDay(end)}`
    } else {
      const days = Number(preset)
      start = toIsoLocal(addDaysLocal(today, -(days - 1)))
      label = `${days} hari terakhir`
    }
    return { rangeLabel: label, effectiveRange: { start, end, customer, area } }
  }, [preset, customStart, customEnd, customer, area])

  const { points, live: trendLive, settled: trendSettled, loading: trendLoading } = useEcoTrend(effectiveRange)
  const { points: mapPoints, loading: mapLoading } = useEcoMapPoints({ ...effectiveRange, category: activeCategory })
  const showOfflineBanner = trendSettled && !trendLive
  const hasActiveFilters = activeCategory !== 'semua' || customer !== 'semua' || area !== 'semua' || preset !== '30'
  const resetFilters = React.useCallback(() => {
    setPreset('30')
    setCustomer('semua')
    setArea('semua')
    setActiveCategory('semua')
    setCustomStart(toIsoLocal(addDaysLocal(todayLocal(), -29)))
    setCustomEnd(toIsoLocal(todayLocal()))
  }, [])

  const sums: Record<EcoCategoryKey, number> = React.useMemo(
    () => ({
      overspeed: points.reduce((s, p) => s + p.overspeed, 0),
      pengereman: points.reduce((s, p) => s + p.pengereman, 0),
      akselerasi: points.reduce((s, p) => s + p.akselerasi, 0),
      tikungan: points.reduce((s, p) => s + p.tikungan, 0),
    }),
    [points],
  )
  const total = sums.overspeed + sums.pengereman + sums.akselerasi + sums.tikungan
  const categories: EcoCategory[] = ecoBreakdownData.map((c) => ({ ...c, count: sums[c.key] }))
  const kritisBadge = points.length ? Math.round((sums.overspeed / Math.max(total, 1)) * 1000) / 10 : 0

  const filteredTotal = activeCategory === 'semua' ? total : sums[activeCategory]
  const filteredMaxDay = Math.max(
    0,
    ...points.map((p) => (activeCategory === 'semua' ? p.total : Number(p[activeCategory]) || 0)),
  )
  const scoreCards: {
    label: string
    value: number
    sub: string
    icon: React.ElementType
    color: string
    category?: EcoCategoryKey
  }[] = [
    { label: 'Total Violations', value: filteredTotal, sub: `${rangeLabel} · maks ${filteredMaxDay}/hari`, icon: Siren, color: 'var(--accent)' },
    { label: 'Harsh Acceleration', value: sums.akselerasi, sub: `${total ? Math.round((sums.akselerasi / total) * 1000) / 10 : 0}% dari total`, icon: Zap, color: CATEGORY_COLOR.akselerasi, category: 'akselerasi' },
    { label: 'Harsh Braking', value: sums.pengereman, sub: `${total ? Math.round((sums.pengereman / total) * 1000) / 10 : 0}% dari total`, icon: Hand, color: CATEGORY_COLOR.pengereman, category: 'pengereman' },
    { label: 'Sharp Turn', value: sums.tikungan, sub: `${total ? Math.round((sums.tikungan / total) * 1000) / 10 : 0}% dari total`, icon: CornerUpRight, color: CATEGORY_COLOR.tikungan, category: 'tikungan' },
    { label: 'Overspeed', value: sums.overspeed, sub: `${kritisBadge}% dari total`, icon: Gauge, color: CATEGORY_COLOR.overspeed, category: 'overspeed' },
  ]

  return (
    <div className="fleetora-eco-page">
      <div className="fleetora-module-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Eco Driving</h1>
          <p className="fleetora-muted mt-1 text-[11px]">
            Analisis pelanggaran berkendara dari estimasi sensor smartphone driver · {rangeLabel}
          </p>
        </div>
      </div>

      {showOfflineBanner && (
        <div className="fleetora-status-alert fleetora-eco-offline-banner" role="alert">
          <OctagonAlert size={16} aria-hidden="true" />
          <span>
            <b>Database belum terhubung</b> — atur <code>VITE_SUPABASE_URL</code> &amp;{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> (lokal: <code>apps/web/.env.local</code>; Vercel: env di dashboard
            proyek), lalu refresh halaman ini.
          </span>
        </div>
      )}

      <section className="fleetora-eco-filterbar" aria-label="Filter tanggal, customer, dan area eco driving">
        <Tabs value={preset} onValueChange={(v) => setPreset(v as RangePreset)}>
          <TabsList aria-label="Periode tanggal" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="7">7 hari</TabsTrigger>
            <TabsTrigger value="14">14 hari</TabsTrigger>
            <TabsTrigger value="30">30 hari</TabsTrigger>
            <TabsTrigger value="month">Bulan ini</TabsTrigger>
            <TabsTrigger value="custom">Custom</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="fleetora-filter-expand" data-open={preset === 'custom'}>
          <div className="fleetora-filter-expand-inner">
            {preset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <DatePicker value={customStart} onChange={setCustomStart} ariaLabel="Tanggal mulai" />
                <span className="fleetora-soft text-[11px]">s/d</span>
                <DatePicker value={customEnd} onChange={setCustomEnd} ariaLabel="Tanggal akhir" />
              </div>
            )}
          </div>
        </div>
        <SelectMenu
          ariaLabel="Filter customer"
          value={customer}
          onChange={setCustomer}
          options={[
            { value: 'semua', label: 'Semua customer' },
            ...customers.map((option) => ({
              value: option.value,
              label: option.value,
              hint: `${option.count.toLocaleString('id-ID')} event`,
            })),
          ]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter area"
          value={area}
          onChange={setArea}
          options={[
            { value: 'semua', label: 'Semua area' },
            ...areas.map((option) => ({
              value: option.value,
              label: option.value,
              hint: `${option.count.toLocaleString('id-ID')} event`,
            })),
          ]}
          size="sm"
        />
        {activeCategory !== 'semua' && (
          <span className="fleetora-actchip">
            <span>{ecoBreakdownData.find((c) => c.key === activeCategory)?.label}</span>
            <button type="button" aria-label="Hapus filter kategori" onClick={() => setActiveCategory('semua')}>
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        )}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Reset filter
          </Button>
        )}
      </section>

      <motion.section
        className="fleetora-eco-scorecards"
        aria-label="Ringkasan pelanggaran eco driving"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.3 }}
      >
        {trendLoading ? (
          <>
            {Array.from({ length: 5 }).map((_, i) => (
              <article className="fleetora-kpi-box fleetora-eco-score-card" key={i} aria-hidden="true">
                <div className="fleetora-skeleton" style={{ width: 38, height: 38, borderRadius: 12 }} />
                <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 16 }} />
                <div className="fleetora-skeleton fleetora-skeleton-line is-value" style={{ marginTop: 10 }} />
                <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: '72%', marginTop: 10 }} />
              </article>
            ))}
          </>
        ) : scoreCards.map((card) => {
          const Icon = card.icon
          return (
            <article
              className={`fleetora-kpi-box fleetora-eco-score-card${card.category ? ' is-clickable' : ''}${card.category && activeCategory === card.category ? ' is-active' : ''}${card.category && activeCategory !== 'semua' && activeCategory !== card.category ? ' is-dimmed' : ''}`}
              key={card.label}
              role={card.category ? 'button' : undefined}
              tabIndex={card.category ? 0 : undefined}
              aria-pressed={card.category ? activeCategory === card.category : undefined}
              aria-label={card.category ? `Filter pelanggaran ${card.label} saja` : undefined}
              onClick={card.category ? () => toggleCategory(card.category as EcoCategoryKey) : undefined}
              onKeyDown={
                card.category
                  ? (event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        toggleCategory(card.category as EcoCategoryKey)
                      }
                    }
                  : undefined
              }
            >
              <div className="fleetora-eco-score-top">
                <span className="fleetora-eco-score-icon" style={{ color: card.color }} aria-hidden="true">
                  <Icon size={18} strokeWidth={1.9} />
                </span>
              </div>
              <span className="fleetora-muted mt-3 block text-[10px] font-semibold tracking-wide uppercase">{card.label}</span>
              <strong className="fleetora-eco-score-value">{card.value.toLocaleString('id-ID')}</strong>
              <small className="fleetora-eco-score-sub">{card.sub}</small>
            </article>
          )
        })}
      </motion.section>

      <div className="fleetora-eco-row">
        <Reveal index={1} className="fleetora-eco-span2">
        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Violations per Day</CardTitle>
              <CardDescription className="mt-1.5">
                Event per hari berdasarkan kategori pelanggaran · hover untuk rincian
              </CardDescription>
            </div>
            <Badge variant="neutral">{rangeLabel}</Badge>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="fleetora-trend-legend" aria-hidden="true">
              <span style={{ opacity: activeCategory === 'semua' || activeCategory === 'overspeed' ? 1 : 0.35 }}><i style={{ background: CATEGORY_COLOR.overspeed }} /> Overspeed</span>
              <span style={{ opacity: activeCategory === 'semua' || activeCategory === 'pengereman' ? 1 : 0.35 }}><i style={{ background: CATEGORY_COLOR.pengereman }} /> Pengereman mendadak</span>
              <span style={{ opacity: activeCategory === 'semua' || activeCategory === 'akselerasi' ? 1 : 0.35 }}><i style={{ background: CATEGORY_COLOR.akselerasi }} /> Akselerasi berlebih</span>
              <span style={{ opacity: activeCategory === 'semua' || activeCategory === 'tikungan' ? 1 : 0.35 }}><i style={{ background: CATEGORY_COLOR.tikungan }} /> Tikungan tajam</span>
            </div>
            {trendLoading ? (
              <div className="fleetora-skeleton fleetora-eco-chart-skeleton" aria-hidden="true" />
            ) : (
              <TrendBarChart points={points} activeCategory={activeCategory} onToggleCategory={toggleCategory} />
            )}
          </CardContent>
        </Card>
        </Reveal>

        <Reveal index={2}>
        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-[15px]">Violations Percentage</CardTitle>
              <Badge variant="neutral">{rangeLabel}</Badge>
            </div>
            <CardDescription className="mt-1.5">
              Distribusi kategori dari total {total.toLocaleString('id-ID')} event
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-4">
            {trendLoading ? (
              <div aria-hidden="true">
                <div className="fleetora-skeleton fleetora-donut-skeleton" />
                <div className="fleetora-skeleton fleetora-skeleton-line" style={{ margin: '0 8px 10px' }} />
                <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ margin: '0 8px 10px' }} />
                <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: '64%', margin: '0 8px' }} />
              </div>
            ) : (
              <DonutChart categories={categories} total={total} activeCategory={activeCategory} onToggleCategory={toggleCategory} />
            )}
          </CardContent>
        </Card>
        </Reveal>
      </div>

      <div className="fleetora-eco-row">
        <Reveal index={3} className="fleetora-eco-span2">
        <Card className="fleetora-eco-card flex flex-col overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-[15px]">Violation Distribution Map</CardTitle>
                <Badge variant="neutral">{mapPoints.length} titik GPS</Badge>
              </div>
              <CardDescription className="mt-1.5">
                Sebaran lokasi kejadian pelanggaran dengan koordinat GPS valid
              </CardDescription>
            </div>
            <div className="fleetora-eco-map-legend" aria-hidden="true">
              <span><i className="is-kritis" /> Kritis</span>
              <span><i className="is-peringatan" /> Peringatan</span>
              <span><i className="is-ringan" /> Ringan</span>
            </div>
          </CardHeader>
          <div className="fleetora-eco-map-wrap">
            <React.Suspense fallback={<div className="fleet-map-loading" role="status">Memuat peta distribusi…</div>}>
              {mapLoading ? (
                <div className="fleet-map-loading" role="status">Memuat titik pelanggaran…</div>
              ) : (
                <EcoMap points={mapPoints} />
              )}
            </React.Suspense>
          </div>
        </Card>
        </Reveal>

        <Reveal index={4}>
          <TopDriversCard range={effectiveRange} rangeLabel={rangeLabel} activeCategory={activeCategory} />
        </Reveal>
      </div>

      <Reveal index={5}>
        <ViolationLogsCard
          onNotify={onNotify}
          category={activeCategory}
          onCategoryChange={setActiveCategory}
          range={effectiveRange}
        />
      </Reveal>
      <p className="fleetora-eco-page-note">
        <OctagonAlert size={12} aria-hidden="true" />
        Skor dampak per event adalah estimasi (akselerasi 1 · pengereman/tikungan 2 · overspeed 3, +1 bila kritis) dan dapat dikalibrasi per tenant.
      </p>
    </div>
  )
}

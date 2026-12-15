import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Gauge, OctagonAlert, Route, Timer, Truck, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DateRangePicker } from '@/components/ui/date-picker'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { SelectMenu } from '@/components/ui/select-menu'
import type { AlertLogTone } from '@/components/ui/alert-log'
import type { PlanningFilters } from './hooks'
import {
  usePlanningHourly,
  usePlanningKpi,
  usePlanningOptions,
  usePlanningRitase,
  usePlanningTopArmada,
  usePlanningTopDrivers,
  usePlanningTrend,
  usePlanningTrips,
  usePlanningTujuan,
} from './hooks'
import type { PlanningTrendPoint, PlanningTripRow } from './data'

type NotifyFn = (title: string, detail: string, tone?: AlertLogTone) => void

const TUJUAN_PALETTE = [
  'var(--accent)',
  'var(--eco-overspeed)',
  'var(--eco-pengereman)',
  'var(--eco-akselerasi)',
  'var(--eco-tikungan)',
  'var(--success)',
  'var(--warning)',
  'var(--info)',
]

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

function formatDayShort(iso: string): string {
  const date = new Date(`${iso}T00:00:00`)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function RitasePerDayChart({ points }: { points: PlanningTrendPoint[] }) {
  const [hover, setHover] = React.useState<number | null>(null)
  const W = 760
  const H = 260
  const PAD = { top: 14, right: 16, bottom: 34, left: 44 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const maxTotal = Math.max(10, Math.ceil(Math.max(0, ...points.map((p) => p.total)) / 10) * 10)
  const band = innerW / Math.max(points.length, 1)
  const barW = Math.min(42, band * 0.62)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxTotal * f))
  const labelEvery = points.length > 14 ? 3 : points.length > 7 ? 2 : 1
  const active = hover !== null ? points[hover] : null
  const activeCx = hover !== null ? PAD.left + band * (hover + 0.5) : 0

  const handleMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const relX = ((event.clientX - rect.left) / rect.width) * W
    const idx = Math.floor((relX - PAD.left) / band)
    setHover(Math.min(points.length - 1, Math.max(0, idx)))
  }

  return (
    <div className="fleetora-trend-chart" role="img" aria-label={`Bar chart ritase per hari selama ${points.length} hari.`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="fleetora-trend-svg" preserveAspectRatio="none" onMouseMove={handleMove} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => {
          const y = PAD.top + innerH - (t / maxTotal) * innerH
          return (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="fleetora-chart-grid" />
              <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="fleetora-chart-axis">{t}</text>
            </g>
          )
        })}
        {points.map((point, i) => {
          const cx = PAD.left + band * (i + 0.5)
          const ontimeH = (point.ontime_departure / maxTotal) * innerH
          const lateH = (point.late_departure / maxTotal) * innerH
          const baseY = PAD.top + innerH
          return (
            <g key={point.date || i} opacity={hover === null || hover === i ? 1 : 0.45}>
              {ontimeH > 0 && (
                <rect x={cx - barW / 2} y={baseY - ontimeH} width={barW} height={Math.max(ontimeH - 1, 1.5)} rx={lateH > 0 ? 1.5 : 4} fill="var(--success)" opacity={0.9} />
              )}
              {lateH > 0 && (
                <rect x={cx - barW / 2} y={baseY - ontimeH - lateH + 0.75} width={barW} height={Math.max(lateH - 1.5, 1.5)} rx={4} fill="var(--danger)" opacity={0.92} />
              )}
              {i % labelEvery === 0 && (
                <text x={cx} y={H - 10} textAnchor="middle" className="fleetora-chart-axis">{point.label}</text>
              )}
            </g>
          )
        })}
        {hover !== null && (
          <line x1={activeCx} x2={activeCx} y1={PAD.top} y2={PAD.top + innerH} className="fleetora-chart-crosshair" />
        )}
      </svg>
      {active && (
        <div
          className="fleetora-chart-tooltip"
          style={{
            left: `${(activeCx / W) * 100}%`,
            top: '10%',
            transform: hover !== null && hover >= points.length - 3 ? 'translate(-112%, 0)' : 'translate(12%, 0)',
          }}
          role="status"
        >
          <b>{active.label}</b>
          <span>Total ritase <strong>{active.total}</strong></span>
          <span>On-time <strong>{active.ontime_departure}</strong></span>
          <span>Late <strong>{active.late_departure}</strong></span>
          <span>Armada aktif <strong>{active.armada_aktif}</strong></span>
        </div>
      )}
    </div>
  )
}

function TujuanDonut({ items }: { items: { tujuan: string; total: number }[] }) {
  const total = items.reduce((s, i) => s + i.total, 0)
  const R = 76
  const CIRC = 2 * Math.PI * R
  const totalSafe = total > 0 ? total : 1
  let acc = 0
  const segments = items.map((item, i) => {
    const len = (item.total / totalSafe) * CIRC
    const seg = { ...item, color: TUJUAN_PALETTE[i % TUJUAN_PALETTE.length], len, offset: acc, frac: item.total / totalSafe }
    acc += len
    return seg
  })
  return (
    <>
      <div className="fleetora-eco-donut-wrap">
        <svg viewBox="0 0 200 200" className="fleetora-eco-donut" role="img" aria-label={`Donut distribusi tujuan: ${segments.map((s) => `${s.tujuan} ${s.total} ritase`).join(', ')}`}>
          <circle cx="100" cy="100" r={R} className="fleetora-donut-track" />
          <g transform="rotate(-90 100 100)">
            {segments.map((s) =>
              s.len > 1 ? (
                <circle
                  key={s.tujuan}
                  cx="100" cy="100" r={R} fill="none" stroke={s.color} strokeWidth={24}
                  strokeDasharray={`${Math.max(s.len - 4, 2)} ${CIRC - Math.max(s.len - 4, 2)}`}
                  strokeDashoffset={-s.offset}
                />
              ) : null,
            )}
          </g>
        </svg>
        <div className="fleetora-donut-center" aria-hidden="true">
          <strong>{total.toLocaleString('id-ID')}</strong>
          <span>total ritase</span>
          <small>top tujuan</small>
        </div>
      </div>
      <ul className="fleetora-eco-legend" aria-label="Distribusi tujuan">
        {segments.map((s) => (
          <li key={s.tujuan}>
            <div className="fleetora-eco-legend-row" style={{ cursor: 'default' }}>
              <span className="fleetora-eco-legend-dot" style={{ background: s.color }} aria-hidden="true" />
              <span className="fleetora-eco-legend-label"><b>{s.tujuan}</b></span>
              <span className="fleetora-eco-legend-value">
                <b>{s.total}</b>
                <small>{(Math.round(s.frac * 1000) / 10).toLocaleString('id-ID')}%</small>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function HourlyChart({ items }: { items: { jam: number; total: number }[] }) {
  const W = 760
  const H = 230
  const PAD = { top: 14, right: 16, bottom: 32, left: 44 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const maxTotal = Math.max(10, Math.ceil(Math.max(0, ...items.map((i) => i.total)) / 10) * 10)
  const peak = items.reduce((best, cur) => (cur.total > best.total ? cur : best), items[0] ?? { jam: 0, total: 0 })
  const band = innerW / 24
  const barW = Math.min(20, band * 0.66)
  return (
    <div role="img" aria-label={`Distribusi jam keberangkatan aktual. Puncak pukul ${String(peak.jam).padStart(2, '0')}:00 dengan ${peak.total} ritase.`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="fleetora-trend-svg" preserveAspectRatio="none">
        {[0, 0.5, 1].map((f) => {
          const y = PAD.top + innerH - f * innerH
          return (
            <g key={f}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="fleetora-chart-grid" />
              <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="fleetora-chart-axis">{Math.round(maxTotal * f)}</text>
            </g>
          )
        })}
        {items.map((item) => {
          const cx = PAD.left + band * (item.jam + 0.5)
          const h = (item.total / maxTotal) * innerH
          const isPeak = item.jam === peak.jam && item.total > 0
          return (
            <g key={item.jam}>
              <title>{`${String(item.jam).padStart(2, '0')}:00 — ${item.total} ritase`}</title>
              <rect
                x={cx - barW / 2}
                y={PAD.top + innerH - h}
                width={barW}
                height={Math.max(h, 1.5)}
                rx={3}
                fill={isPeak ? 'var(--accent)' : 'var(--eco-pengereman)'}
                opacity={0.92}
              />
              {item.jam % 3 === 0 && (
                <text x={cx} y={H - 10} textAnchor="middle" className="fleetora-chart-axis">
                  {String(item.jam).padStart(2, '0')}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function ArmadaAktifLine({ points }: { points: PlanningTrendPoint[] }) {
  const W = 360
  const H = 150
  const PAD = { top: 12, right: 10, bottom: 24, left: 32 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const values = points.map((p) => p.armada_aktif)
  const min = Math.min(...values, 0)
  const max = Math.max(...values, 1)
  const range = Math.max(max - min, 1)
  const coords = points.map((p, i) => ({
    x: PAD.left + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2),
    y: PAD.top + innerH - ((p.armada_aktif - min) / range) * innerH,
  }))
  const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
  const area = coords.length ? `${line} L ${coords[coords.length - 1].x} ${PAD.top + innerH} L ${coords[0].x} ${PAD.top + innerH} Z` : ''
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="fleetora-trend-svg" preserveAspectRatio="none" role="img" aria-label={`Armada aktif per hari berkisar ${min} sampai ${max} unit.`}>
      <defs>
        <linearGradient id="fleetora-armada-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH} y2={PAD.top + innerH} className="fleetora-chart-grid" />
      {area && <path d={area} fill="url(#fleetora-armada-area)" />}
      {line && <path d={line} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
      <text x={PAD.left - 6} y={PAD.top + 4} textAnchor="end" className="fleetora-chart-axis">{max}</text>
      <text x={PAD.left - 6} y={PAD.top + innerH} textAnchor="end" className="fleetora-chart-axis">{min}</text>
    </svg>
  )
}

function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} style={{ padding: '12px 16px' }} aria-hidden="true">
          <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: `${86 - i * 10}%` }} />
          <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 8 }} />
        </li>
      ))}
    </>
  )
}

const TRIP_STATUS_BADGE: Record<string, 'success' | 'danger' | 'warning' | 'info' | 'neutral'> = {
  ONTIME: 'success',
  LATE: 'danger',
  MENUNGGU: 'warning',
  BERANGKAT: 'info',
}

export function PlanningPage({ onNotify }: { onNavigate?: (name: string) => void; onNotify?: NotifyFn }) {
  const prefersReducedMotion = useReducedMotion()
  const [start, setStart] = React.useState(() => toIsoLocal(addDaysLocal(todayLocal(), -29)))
  const [end, setEnd] = React.useState(() => toIsoLocal(todayLocal()))
  const [armada, setArmada] = React.useState('semua')
  const [driver, setDriver] = React.useState('semua')
  const [tujuan, setTujuan] = React.useState('semua')
  const [ritase, setRitase] = React.useState('semua')

  const filters: PlanningFilters = React.useMemo(
    () => ({ start, end, armada, driver, tujuan, ritase }),
    [start, end, armada, driver, tujuan, ritase],
  )
  const rangeLabel = `${formatDayShort(start)} – ${formatDayShort(end)}`
  const spanDays = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1)
  const hasActiveFilters = armada !== 'semua' || driver !== 'semua' || tujuan !== 'semua' || ritase !== 'semua'

  const { kpi, live: kpiLive, loading: kpiLoading } = usePlanningKpi(filters)
  const { points, live: trendLive, loading: trendLoading } = usePlanningTrend(filters)
  const { items: tujuanItems, loading: tujuanLoading } = usePlanningTujuan(filters)
  const tujuanItemsWithLainnya = React.useMemo(() => {
    const sum = tujuanItems.reduce((s, i) => s + i.total, 0)
    const rest = kpi.total_ritase - sum
    return rest > 0 ? [...tujuanItems, { tujuan: 'Lainnya', total: rest }] : tujuanItems
  }, [tujuanItems, kpi.total_ritase])
  const { items: ritaseItems, loading: ritaseLoading } = usePlanningRitase(filters)
  const { items: hourlyItems, loading: hourlyLoading } = usePlanningHourly(filters)
  const { items: topArmada, live: armadaLive, loading: armadaLoading } = usePlanningTopArmada(filters)
  const { items: topDrivers, live: driversLive, loading: driversLoading } = usePlanningTopDrivers(filters)
  const { rows: tripRows, total: tripTotal, loading: tripsLoading, loadMore } = usePlanningTrips(filters)
  const options = usePlanningOptions()
  const live = kpiLive || trendLive || armadaLive || driversLive
  const showOfflineBanner = !kpiLoading && !live

  const resetFilters = React.useCallback(() => {
    setArmada('semua')
    setDriver('semua')
    setTujuan('semua')
    setRitase('semua')
    setStart(toIsoLocal(addDaysLocal(todayLocal(), -29)))
    setEnd(toIsoLocal(todayLocal()))
  }, [])

  const sortedRitase = [...ritaseItems].sort((a, b) => {
    const na = Number.parseInt(a.ritase.replace(/\D/g, ''), 10) || 0
    const nb = Number.parseInt(b.ritase.replace(/\D/g, ''), 10) || 0
    return na - nb
  })
  const ritaseMax = Math.max(1, ...ritaseItems.map((i) => i.total))
  const peakHour = hourlyItems.reduce((best, cur) => (cur.total > best.total ? cur : best), hourlyItems[0] ?? { jam: 0, total: 0 })
  const avgPerDay = spanDays > 0 ? Math.round((kpi.total_ritase / spanDays) * 10) / 10 : 0

  const kpiCards = [
    { label: 'Total Ritase', value: kpi.total_ritase.toLocaleString('id-ID'), sub: rangeLabel, icon: Route, color: 'var(--accent)' },
    { label: 'Armada Beroperasi', value: kpi.armada_beroperasi.toLocaleString('id-ID'), sub: 'unit unik pada periode', icon: Truck, color: 'var(--eco-akselerasi)' },
    { label: 'Driver Bertugas', value: kpi.driver_bertugas.toLocaleString('id-ID'), sub: 'driver unik pada periode', icon: UserRound, color: 'var(--eco-tikungan)' },
    { label: 'On-time Departure', value: `${Number(kpi.ontime_pct).toLocaleString('id-ID')}%`, sub: `${kpi.late_count.toLocaleString('id-ID')} ritase late >15 mnt`, icon: Timer, color: 'var(--success)' },
    { label: 'Rata-rata Keterlambatan', value: kpi.avg_late_minutes ? `${Number(kpi.avg_late_minutes).toLocaleString('id-ID')} mnt` : '—', sub: `deviasi rata-rata ${Number(kpi.avg_deviation).toLocaleString('id-ID')} mnt`, icon: Gauge, color: 'var(--eco-overspeed)' },
  ]

  return (
    <div className="fleetora-eco-page">
      <div className="fleetora-module-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Planning Operasional</h1>
          <p className="fleetora-muted mt-1 text-[11px]">
            Rencana vs aktual keberangkatan armada · lintas filter armada, driver, tujuan &amp; ritase · {rangeLabel}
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

      <section className="fleetora-eco-filterbar" aria-label="Filter planning operasional">
        <DateRangePicker start={start} end={end} onChange={(s, e) => { setStart(s); setEnd(e) }} ariaLabel="Rentang tanggal planning" numberOfMonths={1} />
        <SelectMenu
          ariaLabel="Filter armada"
          value={armada}
          onChange={setArmada}
          options={[{ value: 'semua', label: 'Semua armada' }, ...options.armadas.map((o) => ({ value: o.value, label: o.label, hint: o.hint }))]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter driver"
          value={driver}
          onChange={setDriver}
          options={[{ value: 'semua', label: 'Semua driver' }, ...options.drivers.map((o) => ({ value: o.value, label: o.label, hint: o.hint }))]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter tujuan"
          value={tujuan}
          onChange={setTujuan}
          options={[{ value: 'semua', label: 'Semua tujuan' }, ...options.tujuans.map((o) => ({ value: o.value, label: o.label, hint: o.hint }))]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter ritase"
          value={ritase}
          onChange={setRitase}
          options={[{ value: 'semua', label: 'Semua ritase' }, ...options.ritases.map((o) => ({ value: o.value, label: o.label, hint: o.hint }))]}
          size="sm"
        />
        {(hasActiveFilters || start !== toIsoLocal(addDaysLocal(todayLocal(), -29))) && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>Reset filter</Button>
        )}
      </section>

      <motion.section
        className="fleetora-eco-scorecards"
        aria-label="Ringkasan KPI planning operasional"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.3 }}
      >
        {kpiLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <article className="fleetora-kpi-box fleetora-eco-score-card" key={i} aria-hidden="true">
                <div className="fleetora-skeleton" style={{ width: 38, height: 38, borderRadius: 12 }} />
                <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 16 }} />
                <div className="fleetora-skeleton fleetora-skeleton-line is-value" style={{ marginTop: 10 }} />
                <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: '70%', marginTop: 10 }} />
              </article>
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon
              return (
                <article className="fleetora-kpi-box fleetora-eco-score-card" key={card.label}>
                  <div className="fleetora-eco-score-top">
                    <span className="fleetora-eco-score-icon" style={{ color: card.color }} aria-hidden="true">
                      <Icon size={18} strokeWidth={1.9} />
                    </span>
                  </div>
                  <span className="fleetora-muted mt-3 block text-[10px] font-semibold tracking-wide uppercase">{card.label}</span>
                  <strong className="fleetora-eco-score-value">{card.value}</strong>
                  <small className="fleetora-eco-score-sub">{card.sub}</small>
                </article>
              )
            })}
      </motion.section>

      <div className="fleetora-eco-row">
        <Card className="fleetora-eco-card fleetora-eco-span2 overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Ritase per Hari</CardTitle>
              <CardDescription className="mt-1.5">On-time departure (hijau) vs late (merah) per hari</CardDescription>
            </div>
            <Badge variant="neutral">{rangeLabel}</Badge>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {trendLoading ? (
              <div className="fleetora-skeleton fleetora-eco-chart-skeleton" aria-hidden="true" />
            ) : (
              <RitasePerDayChart points={points} />
            )}
          </CardContent>
        </Card>

        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px]">Distribusi Tujuan</CardTitle>
            <CardDescription className="mt-1.5">Top tujuan bongkar pada periode terpilih</CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-4">
            {tujuanLoading ? (
              <div aria-hidden="true">
                <div className="fleetora-skeleton fleetora-donut-skeleton" />
                <div className="fleetora-skeleton fleetora-skeleton-line" style={{ margin: '0 8px 10px' }} />
                <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ margin: '0 8px' }} />
              </div>
            ) : (
              <TujuanDonut items={tujuanItemsWithLainnya} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="fleetora-eco-row">
        <Card className="fleetora-eco-card fleetora-eco-span2 overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Jam Keberangkatan Aktual</CardTitle>
              <CardDescription className="mt-1.5">
                Puncak pukul {String(peakHour.jam).padStart(2, '0')}:00 · {peakHour.total.toLocaleString('id-ID')} ritase
              </CardDescription>
            </div>
            <Badge variant="neutral">per jam</Badge>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {hourlyLoading ? (
              <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 196 }} aria-hidden="true" />
            ) : (
              <HourlyChart items={hourlyItems} />
            )}
          </CardContent>
        </Card>

        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">Ritase ke-N</CardTitle>
            <CardDescription className="mt-1.5">Sebaran siklus ritase dalam sehari</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {ritaseLoading ? (
              <ul className="fleetora-eco-rank-list" aria-hidden="true"><SkeletonRows /></ul>
            ) : (
              <ul className="fleetora-eco-rank-list" aria-label="Distribusi ritase">
                {sortedRitase.map((item) => (
                  <li key={item.ritase}>
                    <div className="fleetora-eco-rank-row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                      <span className="fleetora-eco-rank-main">
                        <b>{item.ritase}</b>
                        <Progress
                          value={Math.round((item.total / ritaseMax) * 100)}
                          aria-label={`Jumlah ${item.ritase}`}
                          indicatorClassName="[background:var(--eco-akselerasi)]"
                          style={{ height: 5 }}
                          className="fleetora-eco-rank-progress"
                        />
                      </span>
                      <span className="fleetora-eco-rank-value"><b>{item.total.toLocaleString('id-ID')}</b><small>ritase</small></span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="fleetora-eco-row">
        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">Top Armada</CardTitle>
            <CardDescription className="mt-1.5">Ritase terbanyak per armada</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {armadaLoading ? (
              <ul className="fleetora-eco-rank-list" aria-hidden="true"><SkeletonRows /></ul>
            ) : (
              <ul className="fleetora-eco-rank-list" aria-label="Top armada berdasarkan ritase">
                {topArmada.map((item, i) => (
                  <li key={item.nopol}>
                    <div className="fleetora-eco-rank-row">
                      <span className={i === 0 ? 'fleetora-eco-rank-badge is-first' : 'fleetora-eco-rank-badge'} aria-hidden="true">{i + 1}</span>
                      <span className="fleetora-eco-rank-main">
                        <b>{item.nopol}</b>
                        <small>{item.drivers} driver · on-time {Number(item.ontime_pct).toLocaleString('id-ID')}%</small>
                      </span>
                      <span className="fleetora-eco-rank-value"><b>{item.total}</b><small>ritase</small></span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">Top Driver</CardTitle>
            <CardDescription className="mt-1.5">Ritase terbanyak per driver</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {driversLoading ? (
              <ul className="fleetora-eco-rank-list" aria-hidden="true"><SkeletonRows /></ul>
            ) : (
              <ul className="fleetora-eco-rank-list" aria-label="Top driver berdasarkan ritase">
                {topDrivers.map((item, i) => (
                  <li key={`${item.driver_id ?? item.driver}-${i}`}>
                    <div className="fleetora-eco-rank-row">
                      <span className={i === 0 ? 'fleetora-eco-rank-badge is-first' : 'fleetora-eco-rank-badge'} aria-hidden="true">{i + 1}</span>
                      <span className="fleetora-eco-rank-main">
                        <b>{item.driver}</b>
                        <small>on-time {Number(item.ontime_pct).toLocaleString('id-ID')}%</small>
                      </span>
                      <span className="fleetora-eco-rank-value"><b>{item.total}</b><small>ritase</small></span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">Armada Aktif per Hari</CardTitle>
            <CardDescription className="mt-1.5">Cakupan armada beroperasi harian</CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-4">
            {trendLoading ? (
              <div className="fleetora-skeleton" style={{ height: 150 }} aria-hidden="true" />
            ) : (
              <>
                <ArmadaAktifLine points={points} />
                <Separator className="my-4" />
                <dl className="fleetora-planning-insight">
                  <div><dt>Puncak jam berangkat</dt><dd>{String(peakHour.jam).padStart(2, '0')}:00 · {peakHour.total} ritase</dd></div>
                  <div><dt>Tujuan terbanyak</dt><dd>{tujuanItems[0]?.tujuan ?? '—'}{tujuanItems[0] ? ` · ${tujuanItems[0].total} ritase` : ''}</dd></div>
                  <div><dt>Armada teraktif</dt><dd>{topArmada[0]?.nopol ?? '—'}{topArmada[0] ? ` · ${topArmada[0].total} ritase` : ''}</dd></div>
                  <div><dt>Driver terproduktif</dt><dd>{topDrivers[0]?.driver ?? '—'}{topDrivers[0] ? ` · ${topDrivers[0].total} ritase` : ''}</dd></div>
                  <div><dt>Rata-rata ritase/hari</dt><dd>{avgPerDay.toLocaleString('id-ID')} ritase</dd></div>
                </dl>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="fleetora-violations-card overflow-hidden">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
          <div className="min-w-0">
            <CardTitle className="text-[15px]">Rencana Perjalanan</CardTitle>
            <CardDescription className="mt-1.5">
              Daftar ritase sesuai filter · plan vs aktual outpool · klik muat lebih banyak untuk paging
            </CardDescription>
          </div>
          <Badge variant="neutral">{rangeLabel}</Badge>
        </CardHeader>
        <CardContent className="px-2 pb-2 sm:px-3">
          <div className="fleetora-table-wrap" style={{ border: 0, background: 'transparent' }}>
            <table className="fleetora-module-table fleetora-planning-table">
              <thead>
                <tr>
                  <th>Tanggal</th><th>Armada</th><th>Driver</th><th>Shift</th><th>Ritase</th>
                  <th>Tujuan</th><th>Plan</th><th>Aktual</th><th>Deviasi</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tripsLoading && tripRows.length === 0 ? (
                  <tr><td colSpan={10}><div className="fleetora-skeleton fleetora-skeleton-line" style={{ margin: '10px 4px' }} aria-hidden="true" /></td></tr>
                ) : tripRows.map((row: PlanningTripRow, i: number) => (
                  <tr
                    key={`${row.id}-${i}`}
                    onClick={() => onNotify?.(row.id, `${row.nopol} · ${row.driver} · ${row.tujuan} · ${row.status}`, row.status === 'LATE' ? 'danger' : row.status === 'ONTIME' ? 'success' : 'info')}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{formatDayShort(row.tanggal)}</td>
                    <td><b>{row.nopol}</b></td>
                    <td>{row.driver || '—'}</td>
                    <td>{row.shift || '—'}</td>
                    <td>{row.ritase || '—'}</td>
                    <td>{row.tujuan || '—'}</td>
                    <td>{row.plan_dccp?.slice(0, 5) ?? '—'}</td>
                    <td>{row.actual_outpool?.slice(0, 5) ?? '—'}</td>
                    <td>{row.deviasi_menit === null || row.deviasi_menit === undefined ? '—' : `${row.deviasi_menit > 0 ? '+' : ''}${row.deviasi_menit} mnt`}</td>
                    <td>
                      <Badge variant={TRIP_STATUS_BADGE[row.status] ?? 'neutral'}>
                        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {!tripsLoading && tripRows.length === 0 && (
                  <tr><td className="fleetora-empty-state" colSpan={10}>Tidak ada ritase yang cocok dengan filter ini.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
        <Separator />
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <p className="fleetora-violations-foot-note">
            Menampilkan <b>{tripRows.length}</b> dari <b>{tripTotal.toLocaleString('id-ID')}</b> ritase hasil filter · WIB
          </p>
          <Button variant="secondary" size="sm" onClick={loadMore} disabled={tripsLoading || tripRows.length >= tripTotal}>
            {tripsLoading ? 'Memuat…' : 'Muat lebih banyak'}
          </Button>
        </div>
      </Card>
    </div>
  )
}

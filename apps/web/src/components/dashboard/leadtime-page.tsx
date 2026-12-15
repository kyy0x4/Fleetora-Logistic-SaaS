import * as React from 'react'
import { OctagonAlert, PackageCheck, Search, Truck, Undo2, Warehouse, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Bar, BarChart, CartesianGrid, LabelList, Rectangle, XAxis, YAxis, type BarShapeProps } from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { DateMonthPicker, DatePicker } from '@/components/ui/date-picker'
import { Reveal } from '@/components/ui/reveal'
import { SelectMenu } from '@/components/ui/select-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { AlertLogTone } from '@/components/ui/alert-log'
import type { LtProcessKey, LtProcessRow } from './data'
import { LT_PROCESS_LABEL } from './data'
import {
  useLeadtimeAreas,
  useLeadtimeDailyTrend,
  useLeadtimeFleetPlanning,
  useLeadtimeProcesses,
  useLeadtimeReasons,
  useLeadtimeTrips,
  type LeadtimePageFilters,
} from './hooks'

type NotifyFn = (title: string, detail: string, tone?: AlertLogTone) => void
type PeriodMode = 'daily' | 'monthly'
type ProcessFilter = LtProcessKey | 'semua'

const PROCESS_ORDER: LtProcessKey[] = ['OUTPOOL', 'IN_PDC', 'DELIVERY', 'BACKTOPOOL']

const PROCESS_META: Record<LtProcessKey, { icon: React.ElementType; color: string; dataKey: string }> = {
  OUTPOOL: { icon: Truck, color: 'var(--accent)', dataKey: 'devOutpool' },
  IN_PDC: { icon: Warehouse, color: 'var(--eco-pengereman)', dataKey: 'devInpdc' },
  DELIVERY: { icon: PackageCheck, color: 'var(--success)', dataKey: 'devDelivery' },
  BACKTOPOOL: { icon: Undo2, color: 'var(--eco-tikungan)', dataKey: 'devBtp' },
}

const TREND_CONFIG: ChartConfig = {
  advance: { label: 'Advance', color: 'var(--warning)' },
  ontime: { label: 'On-time', color: 'var(--success)' },
  delay: { label: 'Delay', color: 'var(--danger)' },
}

const REASON_CONFIG: ChartConfig = {
  total: { label: 'Trip', color: 'var(--danger)' },
}

function todayLocal(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function toIsoLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatDayShort(iso: string): string {
  const date = new Date(`${iso}T00:00:00`)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function formatMinutesClock(min: number | null | undefined): string {
  if (min === null || min === undefined) return '—'
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

function formatDev(dev: number | null | undefined): string {
  if (dev === null || dev === undefined) return '—'
  const rounded = Math.round(dev)
  return `${rounded > 0 ? '+' : ''}${rounded.toLocaleString('id-ID')} mnt`
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function fmtPct(value: number): string {
  return `${Number(value.toFixed(1)).toLocaleString('id-ID')}%`
}

export type LeadtimePresetKey = 'hari-ini' | 'kemarin' | '3-hari' | '7-hari' | 'bulan-lalu'

function presetRange(key: LeadtimePresetKey): { start: string; end: string } {
  const t = todayLocal()
  switch (key) {
    case 'hari-ini':
      return { start: toIsoLocal(t), end: toIsoLocal(t) }
    case 'kemarin': {
      const y = addDaysLocal(t, -1)
      return { start: toIsoLocal(y), end: toIsoLocal(y) }
    }
    case '3-hari':
      return { start: toIsoLocal(addDaysLocal(t, -2)), end: toIsoLocal(t) }
    case '7-hari':
      return { start: toIsoLocal(addDaysLocal(t, -6)), end: toIsoLocal(t) }
    case 'bulan-lalu':
      return prevMonthRange()
  }
}

function prevMonthRange(): { start: string; end: string } {
  const t = todayLocal()
  const firstThisMonth = new Date(t.getFullYear(), t.getMonth(), 1)
  const lastPrev = new Date(firstThisMonth.getTime() - 1)
  return {
    start: toIsoLocal(new Date(lastPrev.getFullYear(), lastPrev.getMonth(), 1)),
    end: toIsoLocal(lastPrev),
  }
}

function presetKeyForRange(start: string, end: string): LeadtimePresetKey | null {
  const keys: LeadtimePresetKey[] = ['hari-ini', 'kemarin', '3-hari', '7-hari']
  for (const key of keys) {
    const r = presetRange(key)
    if (r.start === start && r.end === end) return key
  }
  return null
}

function addDaysLocal(base: Date, delta: number): Date {
  const next = new Date(base)
  next.setDate(next.getDate() + delta)
  return next
}

const DATE_PRESETS: { key: LeadtimePresetKey; label: string }[] = [
  { key: 'hari-ini', label: 'Hari ini' },
  { key: 'kemarin', label: 'Kemarin' },
  { key: '3-hari', label: '3 hari lalu' },
  { key: '7-hari', label: '7 hari lalu' },
  { key: 'bulan-lalu', label: 'Bulan lalu' },
]

function DatePresets({ activeKey, onPick }: { activeKey: LeadtimePresetKey | null; onPick: (key: LeadtimePresetKey) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter cepat tanggal">
      {DATE_PRESETS.map((preset) => (
        <Button
          key={preset.key}
          type="button"
          size="sm"
          variant={activeKey === preset.key ? 'secondary' : 'ghost'}
          aria-pressed={activeKey === preset.key}
          onClick={() => onPick(preset.key)}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  )
}

export function LeadtimePage({ onNotify }: { onNavigate?: (name: string) => void; onNotify?: NotifyFn }) {
  const [mode, setMode] = React.useState<PeriodMode>('monthly')
  const [dayFrom, setDayFrom] = React.useState(() => toIsoLocal(todayLocal()))
  const [dayTo, setDayTo] = React.useState(() => toIsoLocal(todayLocal()))
  const [monthStart, setMonthStart] = React.useState(() => {
    const t = todayLocal()
    return toIsoLocal(new Date(t.getFullYear(), t.getMonth(), 1))
  })
  const [monthEnd, setMonthEnd] = React.useState(() => {
    const t = todayLocal()
    return toIsoLocal(new Date(t.getFullYear(), t.getMonth() + 1, 0))
  })
  const [area, setArea] = React.useState('semua')
  const [activeProcess, setActiveProcess] = React.useState<ProcessFilter>('semua')
  const [activeReason, setActiveReason] = React.useState<string | null>(null)
  const [trendHover, setTrendHover] = React.useState<number | null>(null)
  const [tripQueryInput, setTripQueryInput] = React.useState('')
  const [tripSearch, setTripSearch] = React.useState('')
  React.useEffect(() => {
    const t = window.setTimeout(() => setTripSearch(tripQueryInput.trim()), 300)
    return () => window.clearTimeout(t)
  }, [tripQueryInput])
  const prefersReducedMotion = useReducedMotion()

  // Fade-in stagger per batang + redup batang lain saat hover (pola Planning/Eco Driving)
  const renderTrendShape = (props: BarShapeProps) => (
    <motion.g
      key={`trend-seg-${props.index}`}
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: trendHover === null || trendHover === props.index ? 1 : 0.35 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, delay: prefersReducedMotion ? 0 : Math.min(props.index, 24) * 0.015 }}
    >
      <Rectangle
        x={props.x} y={props.y} width={props.width} height={props.height}
        radius={props.radius} fill={props.fill} isAnimationActive={false}
        onClick={props.onClick} onMouseEnter={props.onMouseEnter} onMouseLeave={props.onMouseLeave}
      />
    </motion.g>
  )

  const renderReasonShape = (props: BarShapeProps) => {
    const active = activeReason === null || reasonChartData[props.index]?.reason === activeReason
    return (
      <motion.g
        key={`reason-seg-${props.index}`}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: active ? 1 : 0.3 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, delay: prefersReducedMotion ? 0 : Math.min(props.index, 24) * 0.015 }}
      >
        <Rectangle
          x={props.x} y={props.y} width={props.width} height={props.height}
          radius={props.radius} fill={props.fill} isAnimationActive={false}
          onClick={props.onClick} onMouseEnter={props.onMouseEnter} onMouseLeave={props.onMouseLeave}
        />
      </motion.g>
    )
  }

  const start = mode === 'daily' ? (dayFrom <= dayTo ? dayFrom : dayTo) : monthStart
  const end = mode === 'daily' ? (dayFrom <= dayTo ? dayTo : dayFrom) : monthEnd
  const rangeLabel = start === end ? formatDayShort(start) : `${formatDayShort(start)} – ${formatDayShort(end)}`
  const hasActiveFilters = area !== 'semua' || activeProcess !== 'semua' || activeReason !== null || tripSearch !== ''

  const filters: LeadtimePageFilters = React.useMemo(
    () => ({ start, end, area, process: activeProcess, reason: activeReason ?? undefined }),
    [start, end, area, activeProcess, activeReason],
  )
  const chartFilterKey = `${start}|${end}|${area}|${activeProcess}|${activeReason ?? ''}`

  const { rows: processRows, live: processLive, loading: processLoading } = useLeadtimeProcesses(filters)
  const { points: trendPoints, loading: trendLoading } = useLeadtimeDailyTrend(filters)
  const { rows: reasonRows, loading: reasonsLoading } = useLeadtimeReasons(filters)
  const { rows: fleetRows, loading: fleetLoading } = useLeadtimeFleetPlanning(filters)
  const { rows: tripRows, total: tripTotal, loading: tripsLoading, loadMore } = useLeadtimeTrips({ ...filters, search: tripSearch || undefined })
  const areaOptions = useLeadtimeAreas()

  const showOfflineBanner = !processLoading && !processLive

  const toggleProcess = React.useCallback((process: LtProcessKey) => {
    setActiveProcess((prev) => (prev === process ? 'semua' : process))
  }, [])

  const resetFilters = React.useCallback(() => {
    setTripQueryInput('')
    setTripSearch('')
    setArea('semua')
    setActiveProcess('semua')
    setActiveReason(null)
    setMode('monthly')
    const t = todayLocal()
    setDayFrom(toIsoLocal(t))
    setDayTo(toIsoLocal(t))
    setMonthStart(toIsoLocal(new Date(t.getFullYear(), t.getMonth(), 1)))
    setMonthEnd(toIsoLocal(new Date(t.getFullYear(), t.getMonth() + 1, 0)))
  }, [])

  const applyPreset = React.useCallback((key: LeadtimePresetKey) => {
    if (key === 'bulan-lalu') {
      const r = prevMonthRange()
      setMode('monthly')
      setMonthStart(r.start)
      setMonthEnd(r.end)
      return
    }
    const r = presetRange(key)
    setMode('daily')
    setDayFrom(r.start)
    setDayTo(r.end)
  }, [])

  const processByKey = React.useMemo(() => {
    const map = new Map<string, LtProcessRow>()
    for (const row of processRows) map.set(row.process, row)
    return map
  }, [processRows])

  const chartData = React.useMemo(
    () =>
      trendPoints.map((p) => ({
        label: p.label,
        advance: p.advance_count,
        ontime: p.ontime_count,
        delay: p.delay_count,
      })),
    [trendPoints],
  )
  const trendTotals = React.useMemo(
    () => ({
      advance: chartData.reduce((sum, d) => sum + d.advance, 0),
      ontime: chartData.reduce((sum, d) => sum + d.ontime, 0),
      delay: chartData.reduce((sum, d) => sum + d.delay, 0),
    }),
    [chartData],
  )

  const reasonChartData = React.useMemo(() => {
    const totals = new Map<string, number>()
    for (const r of reasonRows) {
      if (activeProcess !== 'semua' && r.process !== activeProcess) continue
      totals.set(r.reason, (totals.get(r.reason) ?? 0) + r.total)
    }
    return [...totals.entries()]
      .map(([reason, total]) => ({ reason, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8)
      .reverse()
  }, [reasonRows, activeProcess])

  const fleetTotals = React.useMemo(
    () => ({
      planned: fleetRows.reduce((s, r) => s + r.planned, 0),
      delivered: fleetRows.reduce((s, r) => s + r.delivered, 0),
    }),
    [fleetRows],
  )
  const fleetPct = pct(fleetTotals.delivered, fleetTotals.planned)

  const tickStyle = { fill: 'var(--text-soft)', fontSize: 11 } as const

  return (
    <div className="fleetora-eco-page">
      <div className="fleetora-module-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Leadtime</h1>
          <p className="fleetora-muted mt-1 text-[11px]">
            Plan vs aktual per proses: Outpool, In PDC, Delivery, Back to Pool · on-time dalam toleransi ±15 menit · {rangeLabel}
            {activeProcess !== 'semua' ? ` · fokus ${LT_PROCESS_LABEL[activeProcess]}` : ''}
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

      <section className="fleetora-eco-filterbar" aria-label="Filter leadtime">
        <Tabs value={mode} onValueChange={(v) => setMode(v as PeriodMode)}>
          <TabsList aria-label="Mode periode leadtime" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="daily">Harian</TabsTrigger>
            <TabsTrigger value="monthly">Bulanan</TabsTrigger>
          </TabsList>
        </Tabs>
        {mode === 'daily' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="fleetora-soft text-[11px]">Dari</span>
            <DatePicker value={dayFrom} onChange={setDayFrom} ariaLabel="Tanggal mulai" />
            <span className="fleetora-soft text-[11px]">Sampai</span>
            <DatePicker value={dayTo} onChange={setDayTo} ariaLabel="Tanggal akhir" />
          </div>
        ) : (
          <DateMonthPicker value={monthStart} onChange={(s, e) => { setMonthStart(s); setMonthEnd(e) }} ariaLabel="Bulan leadtime" />
        )}
        <DatePresets
          activeKey={
            mode === 'monthly'
              ? (monthStart === prevMonthRange().start ? 'bulan-lalu' : null)
              : presetKeyForRange(start, end)
          }
          onPick={(key) => applyPreset(key)}
        />
        <SelectMenu
          ariaLabel="Filter area"
          value={area}
          onChange={setArea}
          options={[{ value: 'semua', label: 'Semua area' }, ...areaOptions]}
          size="sm"
        />
        {activeProcess !== 'semua' && (
          <span className="fleetora-actchip">
            <span>{LT_PROCESS_LABEL[activeProcess]} saja</span>
            <button type="button" aria-label="Hapus fokus proses" onClick={() => setActiveProcess('semua')}>
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        )}
        {activeReason !== null && (
          <span className="fleetora-actchip">
            <span>Reason: {activeReason}</span>
            <button type="button" aria-label="Hapus filter reason delay" onClick={() => setActiveReason(null)}>
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        )}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>Reset filter</Button>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan per proses leadtime">
        {PROCESS_ORDER.map((process, i) => {
          const meta = PROCESS_META[process]
          const Icon = meta.icon
          const row = processByKey.get(process)
          const evaluated = row?.evaluated ?? 0
          const ontime = row?.ontime_count ?? 0
          const advance = row?.advance_count ?? 0
          const delay = row?.delay_count ?? 0
          const dimmed = activeProcess !== 'semua' && activeProcess !== process
          return (
            <Reveal key={process} index={i + 1}>
              <article
                className={`fleetora-kpi-box fleetora-eco-score-card is-clickable${activeProcess === process ? ' is-active' : ''}${dimmed ? ' is-dimmed' : ''}`}
                style={{ height: '100%' }}
                role="button"
                tabIndex={0}
                aria-pressed={activeProcess === process}
                aria-label={`Filter semua tampilan ke proses ${LT_PROCESS_LABEL[process]}`}
                onClick={() => toggleProcess(process)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    toggleProcess(process)
                  }
                }}
              >
                <div className="fleetora-eco-score-top">
                  <span className="fleetora-eco-score-icon" style={{ color: meta.color }} aria-hidden="true">
                    <Icon size={18} strokeWidth={1.9} />
                  </span>
                  <span className="fleetora-muted text-[10px] font-semibold tracking-wide uppercase">
                    {processLoading ? '…' : `${evaluated.toLocaleString('id-ID')} trip terevaluasi`}
                  </span>
                </div>
                <span className="fleetora-muted mt-3 block text-[10px] font-semibold tracking-wide uppercase">
                  {LT_PROCESS_LABEL[process]}
                </span>
                {processLoading ? (
                  <div className="fleetora-skeleton fleetora-skeleton-line is-value" style={{ marginTop: 10 }} aria-hidden="true" />
                ) : (
                  <strong className="fleetora-eco-score-value">
                    {evaluated > 0 ? fmtPct(pct(ontime, evaluated)) : '—'}
                    <span> on-time</span>
                  </strong>
                )}
                <div
                  key={chartFilterKey}
                  className="fleetora-eco-rank-progress"
                  style={{ height: 6, display: 'flex', overflow: 'hidden', borderRadius: 999, background: 'var(--surface-raised)' }}
                  role="img"
                  aria-label={`Advance ${advance.toLocaleString('id-ID')}, on-time ${ontime.toLocaleString('id-ID')}, delay ${delay.toLocaleString('id-ID')} dari ${evaluated.toLocaleString('id-ID')} trip`}
                >
                  {[['var(--warning)', advance], ['var(--success)', ontime], ['var(--danger)', delay]].map(([color, count], segIdx) => (
                    <motion.span
                      key={String(color)}
                      initial={{ flexBasis: '0%' }}
                      animate={{ flexBasis: `${pct(Number(count), evaluated)}%` }}
                      transition={{ duration: 0.55, delay: segIdx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      style={{ background: String(color), height: '100%' }}
                    />
                  ))}
                </div>
                <small className="fleetora-eco-score-sub" style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px' }}>
                  <span><i className="fleetora-eco-legend-dot" style={{ background: 'var(--warning)', display: 'inline-block', verticalAlign: 'middle', marginRight: 4 }} />Advance <b>{advance.toLocaleString('id-ID')}</b> ({fmtPct(pct(advance, evaluated))})</span>
                  <span><i className="fleetora-eco-legend-dot" style={{ background: 'var(--success)', display: 'inline-block', verticalAlign: 'middle', marginRight: 4 }} />On-time <b>{ontime.toLocaleString('id-ID')}</b></span>
                  <span><i className="fleetora-eco-legend-dot" style={{ background: 'var(--danger)', display: 'inline-block', verticalAlign: 'middle', marginRight: 4 }} />Delay <b>{delay.toLocaleString('id-ID')}</b> ({fmtPct(pct(delay, evaluated))})</span>
                </small>
                <small className="fleetora-eco-score-sub">
                  Plan rata-rata <b>{formatMinutesClock(row?.avg_plan_min)}</b> · Aktual <b>{formatMinutesClock(row?.avg_actual_min)}</b>
                </small>
                <small className="fleetora-eco-score-sub">
                  Deviasi median <b style={{ color: (row?.median_deviation ?? 0) > 15 ? 'var(--danger)' : undefined }}>{formatDev(row?.median_deviation)}</b>
                  {' '}· rata-rata {formatDev(row?.avg_deviation)}
                </small>
              </article>
            </Reveal>
          )
        })}
      </div>

      <Reveal index={5}>
        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Fleet Planning — Ritase ke Delivery</CardTitle>
              <CardDescription className="mt-1.5">
                Ritase terencana (punya plan delivery) vs yang aktualnya sudah sampai delivery
              </CardDescription>
            </div>
            <Badge variant="neutral">{rangeLabel}</Badge>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
              <dl className="fleetora-planning-insight" aria-label="Ringkasan fleet planning">
                <div><dt>Plan ritase</dt><dd>{fleetLoading ? '…' : fleetTotals.planned.toLocaleString('id-ID')}</dd></div>
                <div><dt>Sudah delivery</dt><dd>{fleetLoading ? '…' : fleetTotals.delivered.toLocaleString('id-ID')}</dd></div>
                <div><dt>Belum delivery</dt><dd>{fleetLoading ? '…' : (fleetTotals.planned - fleetTotals.delivered).toLocaleString('id-ID')}</dd></div>
                <div><dt>Tercapai</dt><dd>{fleetLoading ? '…' : fmtPct(fleetPct)}</dd></div>
              </dl>
              {fleetLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 220 }} aria-hidden="true" />
              ) : fleetRows.length === 0 ? (
                <div className="fleetora-violations-empty">
                  <b>Belum ada data fleet planning.</b>
                  <small>Coba area atau periode lain.</small>
                </div>
              ) : (
                <div key={chartFilterKey} role="img" aria-label={`Progress ritase sampai delivery: ${fleetTotals.delivered.toLocaleString('id-ID')} dari ${fleetTotals.planned.toLocaleString('id-ID')} ritase (${fmtPct(fleetPct)})`}>
                  <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-[11px]">
                    <b>{area === 'semua' ? 'Semua area' : area}</b>
                    <span className="fleetora-muted">
                      {fleetTotals.delivered.toLocaleString('id-ID')} / {fleetTotals.planned.toLocaleString('id-ID')} ritase ·{' '}
                      <b style={{ color: 'var(--text-primary)' }}>{fmtPct(fleetPct)}</b>
                    </span>
                  </div>
                  <div style={{ height: 12, borderRadius: 999, background: 'var(--surface-raised)', overflow: 'hidden' }}>
                    <motion.div
                      initial={{ width: '0%' }}
                      animate={{ width: `${fleetPct}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      style={{ height: '100%', borderRadius: 999, background: 'var(--success)' }}
                    />
                  </div>
                  <p className="fleetora-muted mt-2 text-[10px]">
                    Belum delivery {(fleetTotals.planned - fleetTotals.delivered).toLocaleString('id-ID')} ritase — saring area di filter atas untuk melihat satu area.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </Reveal>

      <div className="fleetora-eco-row">
        <Reveal index={6} className="fleetora-eco-span2">
          <Card className="fleetora-eco-card flex flex-col overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
              <div className="min-w-0">
                <CardTitle className="text-[15px]">Tren On-time vs Delay per Hari</CardTitle>
                <CardDescription className="mt-1.5">
                  Jumlah trip per status dari {activeProcess === 'semua' ? 'semua proses (Outpool–Back to Pool)' : `proses ${LT_PROCESS_LABEL[activeProcess]}`} · hari tanpa trip tidak ditampilkan
                </CardDescription>
              </div>
              <Badge variant="neutral">{rangeLabel}</Badge>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col px-5 pb-5">
              <div className="fleetora-trend-legend" aria-label="Total per status pada periode terpilih">
                <span><i style={{ background: 'var(--warning)' }} /> Advance <b>{trendTotals.advance.toLocaleString('id-ID')}</b></span>
                <span><i style={{ background: 'var(--success)' }} /> On-time <b>{trendTotals.ontime.toLocaleString('id-ID')}</b></span>
                <span><i style={{ background: 'var(--danger)' }} /> Delay <b>{trendTotals.delay.toLocaleString('id-ID')}</b></span>
              </div>
              {trendLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 280 }} aria-hidden="true" />
              ) : chartData.length === 0 ? (
                <div className="fleetora-violations-empty" style={{ minHeight: 280 }}>
                  <b>Belum ada data tren.</b>
                  <small>Coba area atau periode lain.</small>
                </div>
              ) : (
                <ChartContainer key={chartFilterKey} config={TREND_CONFIG} className="h-[280px] w-full">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                    barCategoryGap="28%"
                    onMouseLeave={() => setTrendHover(null)}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} tick={tickStyle} />
                    <YAxis width={52} tickLine={false} axisLine={false} tick={tickStyle} allowDecimals={false} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value) => `${Number(value ?? 0).toLocaleString('id-ID')} trip`}
                        />
                      }
                    />
                    <Bar
                      dataKey="advance" name="Advance" stackId="status" fill="var(--color-advance)" maxBarSize={36} isAnimationActive={false}
                      shape={renderTrendShape}
                      onMouseEnter={(_, index) => setTrendHover(index)}
                    />
                    <Bar
                      dataKey="ontime" name="On-time" stackId="status" fill="var(--color-ontime)" maxBarSize={36} isAnimationActive={false}
                      shape={renderTrendShape}
                      onMouseEnter={(_, index) => setTrendHover(index)}
                    />
                    <Bar
                      dataKey="delay" name="Delay" stackId="status" fill="var(--color-delay)" radius={[5, 5, 0, 0]} maxBarSize={36} isAnimationActive={false}
                      shape={renderTrendShape}
                      onMouseEnter={(_, index) => setTrendHover(index)}
                    />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal index={7}>
          <Card className="fleetora-eco-card flex flex-col overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-[15px]">Reason Delay</CardTitle>
              <CardDescription className="mt-1.5">
                {activeProcess === 'semua'
                  ? 'Penyebab keterlambatan terbanyak semua proses · klik bar untuk memfilter tabel'
                  : `Penyebab keterlambatan pada proses ${LT_PROCESS_LABEL[activeProcess]} · klik bar untuk memfilter tabel`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col px-5 pb-5">
              {reasonsLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 240 }} aria-hidden="true" />
              ) : reasonChartData.length === 0 ? (
                <div className="fleetora-violations-empty" style={{ flex: 1 }}>
                  <b>Tidak ada reason delay tercatat.</b>
                  <small>Delay tanpa catatan penyebab pada periode ini.</small>
                </div>
              ) : (
                <ChartContainer key={chartFilterKey} config={REASON_CONFIG} className="h-[264px] w-full">
                  <BarChart data={reasonChartData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" tickLine={false} axisLine={false} tick={tickStyle} />
                    <YAxis type="category" dataKey="reason" width={168} tickLine={false} axisLine={false} tick={{ ...tickStyle, fontSize: 10 }} />
                    <ChartTooltip
                      content={<ChartTooltipContent formatter={(value) => `${value.toLocaleString('id-ID')} trip`} />}
                    />
                    <Bar
                      dataKey="total"
                      isAnimationActive={false}
                      name="Trip"
                      fill="var(--color-total)"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                      style={{ cursor: 'pointer' }}
                      shape={renderReasonShape}
                      onClick={(_data, index) => {
                        const reason = reasonChartData[index]?.reason
                        if (reason) setActiveReason((prev) => (prev === reason ? null : reason))
                      }}
                    >
                      <LabelList
                        dataKey="total"
                        position="right"
                        fill="var(--text-muted)"
                        fontSize={11}
                        formatter={(value) => Number(value ?? 0).toLocaleString('id-ID')}
                      />
                    </Bar>
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <Reveal index={8}>
        <Card className="fleetora-violations-card overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Detail Trip Leadtime</CardTitle>
              <CardDescription className="mt-1.5">
                {activeReason
                  ? `Hanya trip dengan reason "${activeReason}"${activeProcess !== 'semua' ? ` pada proses ${LT_PROCESS_LABEL[activeProcess]}` : ''}`
                  : activeProcess === 'semua'
                    ? 'Plan → aktual dan deviasi tiap proses · klik baris untuk ringkasan singkat'
                    : `Hanya trip yang delay pada proses ${LT_PROCESS_LABEL[activeProcess]} · klik kartu proses lain untuk mengganti fokus`}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="fleetora-search-field">
                <Search size={13} aria-hidden="true" />
                <input
                  value={tripQueryInput}
                  onChange={(e) => setTripQueryInput(e.target.value)}
                  placeholder="Cari plat, driver, ritase…"
                  aria-label="Cari trip leadtime"
                />
              </label>
              <Badge variant="neutral">{rangeLabel}</Badge>
            </div>
          </CardHeader>
          <CardContent className="px-2 pb-2 sm:px-3">
            <div className="fleetora-table-wrap" style={{ border: 0, background: 'transparent' }}>
              <table className="fleetora-module-table fleetora-planning-table">
                <thead>
                  <tr>
                    <th>Tanggal</th><th>Armada / Driver</th><th>Ritase</th><th>Area</th>
                    <th>Outpool</th><th>In PDC</th><th>Delivery</th><th>Status</th><th>Back to Pool</th><th>Reason Delay</th>
                  </tr>
                </thead>
                <tbody>
                  {tripsLoading && tripRows.length === 0 ? (
                    <tr><td colSpan={10}><div className="fleetora-skeleton fleetora-skeleton-line" style={{ margin: '10px 4px' }} aria-hidden="true" /></td></tr>
                  ) : tripRows.map((row, i) => {
                    const reasons = [
                      row.rd_outpool && `Outpool: ${row.rd_outpool}`,
                      row.rd_inpdc && `In PDC: ${row.rd_inpdc}`,
                      row.rd_delivery && `Delivery: ${row.rd_delivery}`,
                      row.rd_btp && `BackToPool: ${row.rd_btp}`,
                    ].filter(Boolean)
                    return (
                      <tr
                        key={`${row.id}-${i}`}
                        onClick={() => onNotify?.(row.id, `${row.nopol} · ${row.driver} · ${row.area} · ${row.eval_delivery ?? '—'}`, row.eval_delivery === 'Delay' ? 'danger' : 'success')}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>{formatDayShort(row.tanggal)}</td>
                        <td><b>{row.nopol}</b><br /><small className="fleetora-muted">{row.driver || '—'} · {row.shift || '—'}</small></td>
                        <td>{row.ritase || '—'}</td>
                        <td>{row.area || '—'}</td>
                        <ProcessCell plan={row.outpool_plan} actual={row.outpool_actual} dev={row.dev_outpool} />
                        <ProcessCell plan={row.inpdc_plan} actual={row.inpdc_actual} dev={row.dev_inpdc} />
                        <ProcessCell plan={row.delivery_plan} actual={row.delivery_actual} dev={row.dev_delivery} />
                        <td><Badge variant={evalBadgeVariant(row.eval_delivery, row.dev_delivery)}>{row.eval_delivery ?? (row.dev_delivery === null ? '—' : row.dev_delivery > 15 ? 'Delay' : 'OnTime')}</Badge></td>
                        <ProcessCell plan={row.btp_plan} actual={row.btp_actual} dev={row.dev_btp} />
                        <td title={reasons.join(' · ') || row.keterangan || undefined}>
                          {reasons.length ? reasons.join(' · ') : row.keterangan || '—'}
                        </td>
                      </tr>
                    )
                  })}
                  {!tripsLoading && tripRows.length === 0 && (
                    <tr><td className="fleetora-empty-state" colSpan={10}>Tidak ada trip yang cocok dengan filter ini.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <p className="fleetora-violations-foot-note">
              Menampilkan <b>{tripRows.length}</b> dari <b>{tripTotal.toLocaleString('id-ID')}</b> trip hasil filter · WIB
            </p>
            <Button variant="secondary" size="sm" onClick={loadMore} disabled={tripsLoading || tripRows.length >= tripTotal}>
              {tripsLoading ? 'Memuat…' : 'Muat lebih banyak'}
            </Button>
          </div>
        </Card>
      </Reveal>
    </div>
  )
}

function evalBadgeVariant(evalText: string | null | undefined, dev?: number | null): 'danger' | 'success' | 'neutral' {
  if (evalText === 'Delay') return 'danger'
  if (evalText === 'OnTime' || evalText === 'Advance' || evalText === 'On Time') return 'success'
  if (dev === null || dev === undefined) return 'neutral'
  return dev > 15 ? 'danger' : 'success'
}

function ProcessCell({ plan, actual, dev }: { plan: string | null; actual: string | null; dev: number | null }) {
  const planLabel = plan ? plan.slice(0, 5) : '—'
  const actualLabel = actual ? actual.slice(0, 5) : '—'
  return (
    <td>
      <span className="fleetora-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{planLabel} → {actualLabel}</span>{' '}
      <Badge variant={dev === null ? 'neutral' : dev > 15 ? 'danger' : 'success'}>{formatDev(dev)}</Badge>
    </td>
  )
}

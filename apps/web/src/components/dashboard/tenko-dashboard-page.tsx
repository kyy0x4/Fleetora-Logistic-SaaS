import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  Bar, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, Rectangle, XAxis, YAxis, type BarShapeProps,
} from 'recharts'
import { ClipboardCheck, FlaskConical, HeartPulse, OctagonAlert, Search, Thermometer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { DateMonthPicker, DateRangePicker } from '@/components/ui/date-picker'
import { DriverAvatar } from '@/components/ui/driver-avatar'
import { Reveal } from '@/components/ui/reveal'
import { SelectMenu } from '@/components/ui/select-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { TenkoCheckRow } from './data'
import {
  useTenkoCauses,
  useTenkoChecks,
  useTenkoKpi,
  useTenkoOptions,
  useTenkoPareto,
  useTenkoStatus,
  useTenkoTrend,
  type TenkoCheckFilters,
} from './hooks'

type PeriodMode = 'daily' | 'monthly'
type MetricKey = 'tensi' | 'suhu' | 'alkohol' | 'denyut' | 'tidur' | 'fatigue' | 'mata'
type FlagFilter = 'tensi' | 'suhu' | 'alkohol' | 'ng' | null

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
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

type PresetKey = 'hari-ini' | 'kemarin' | '3-hari' | '7-hari' | 'bulan-lalu'

const DATE_PRESETS: { key: PresetKey; label: string }[] = [
  { key: 'hari-ini', label: 'Hari ini' },
  { key: 'kemarin', label: 'Kemarin' },
  { key: '3-hari', label: '3 hari lalu' },
  { key: '7-hari', label: '7 hari lalu' },
  { key: 'bulan-lalu', label: 'Bulan lalu' },
]

function presetRange(key: PresetKey): { start: string; end: string } {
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
    case 'bulan-lalu': {
      const firstThisMonth = new Date(t.getFullYear(), t.getMonth(), 1)
      const lastPrev = new Date(firstThisMonth.getTime() - 1)
      return {
        start: toIsoLocal(new Date(lastPrev.getFullYear(), lastPrev.getMonth(), 1)),
        end: toIsoLocal(lastPrev),
      }
    }
  }
}

const TREND_CONFIG: ChartConfig = {
  abnormal: { label: 'Abnormal', color: 'var(--danger)' },
  avg_sistolik: { label: 'Rata-rata sistolik', color: 'var(--accent)' },
  avg_diastolik: { label: 'Rata-rata diastolik', color: 'var(--info)' },
  avg_suhu: { label: 'Rata-rata suhu (°C)', color: 'var(--warning)' },
  avg_alkohol: { label: 'Rata-rata alkohol', color: 'var(--eco-overspeed)' },
  avg_denyut: { label: 'Rata-rata denyut', color: 'var(--success)' },
  avg_tidur: { label: 'Rata-rata tidur (jam)', color: 'var(--info)' },
  pct_fatigue: { label: '% fatigue abnormal', color: 'var(--warning)' },
  pct_mata: { label: '% mata abnormal', color: 'var(--accent)' },
}

const PARETO_CONFIG: ChartConfig = {
  total: { label: 'Kasus', color: 'var(--accent)' },
  kumulatif: { label: 'Kumulatif %', color: 'var(--text-muted)' },
}

const HASIL_COLORS: Record<string, string> = {
  OK: 'var(--success)',
  FIT_WITH_RESTRICTION: 'var(--warning)',
  NG: 'var(--danger)',
}

function hasilLabel(hasil: string): string {
  if (hasil === 'OK') return 'OK'
  if (hasil === 'FIT_WITH_RESTRICTION') return 'Fit With Restriction'
  if (hasil === 'NG') return 'NG'
  return hasil
}

function hasilBadgeVariant(hasil: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (hasil === 'OK') return 'success'
  if (hasil === 'FIT_WITH_RESTRICTION') return 'warning'
  if (hasil === 'NG') return 'danger'
  return 'neutral'
}

const METRICS: Record<
  MetricKey,
  {
    label: string
    barField: 'abn_tensi' | 'abn_suhu' | 'alkohol_n' | 'abn_denyut' | 'abn_tidur' | 'abn_fatigue' | 'abn_mata'
    lines: { key: string; color: string }[]
    note: string
  }
> = {
  tensi: {
    label: 'Tensi',
    barField: 'abn_tensi',
    lines: [
      { key: 'avg_sistolik', color: 'var(--accent)' },
      { key: 'avg_diastolik', color: 'var(--info)' },
    ],
    note: 'Abnormal: sistolik ≥130 / diastolik ≥85 / sistolik <90 / diastolik <60.',
  },
  suhu: {
    label: 'Suhu',
    barField: 'abn_suhu',
    lines: [{ key: 'avg_suhu', color: 'var(--warning)' }],
    note: 'Abnormal: >37,5 °C atau <35,5 °C.',
  },
  alkohol: {
    label: 'Alkohol',
    barField: 'alkohol_n',
    lines: [{ key: 'avg_alkohol', color: 'var(--eco-overspeed)' }],
    note: 'Terdeteksi bila kadar alkohol tercatat > 0.',
  },
  denyut: {
    label: 'Denyut',
    barField: 'abn_denyut',
    lines: [{ key: 'avg_denyut', color: 'var(--success)' }],
    note: 'Abnormal: <60 atau >100 x/mnt. Rata-rata hanya dari data sheet (era web mencatat angka tetap).',
  },
  tidur: {
    label: 'Tidur',
    barField: 'abn_tidur',
    lines: [{ key: 'avg_tidur', color: 'var(--info)' }],
    note: 'Kurang tidur: <6 jam (hanya tercatat di data sheet).',
  },
  fatigue: {
    label: 'Fatigue',
    barField: 'abn_fatigue',
    lines: [{ key: 'pct_fatigue', color: 'var(--warning)' }],
    note: 'Garis = % pemeriksaan dengan fatigue abnormal per hari.',
  },
  mata: {
    label: 'Mata',
    barField: 'abn_mata',
    lines: [{ key: 'pct_mata', color: 'var(--accent)' }],
    note: 'Garis = % pemeriksaan dengan mata/snellen abnormal per hari.',
  },
}

export function TenkoDashboardPage({ onNotify }: { onNotify?: (title: string, detail: string, tone?: 'info' | 'success' | 'warning' | 'danger', target?: string) => void }) {
  const prefersReducedMotion = useReducedMotion()
  const [mode, setMode] = React.useState<PeriodMode>('daily')
  const [dayFrom, setDayFrom] = React.useState(() => toIsoLocal(addDaysLocal(todayLocal(), -29)))
  const [dayTo, setDayTo] = React.useState(() => toIsoLocal(todayLocal()))
  const [monthStart, setMonthStart] = React.useState(() => {
    const t = todayLocal()
    return toIsoLocal(new Date(t.getFullYear(), t.getMonth(), 1))
  })
  const [monthEnd, setMonthEnd] = React.useState(() => toIsoLocal(todayLocal()))
  const [area, setArea] = React.useState('semua')
  const [customer, setCustomer] = React.useState('semua')
  const [personel, setPersonel] = React.useState('semua')
  const [activeFlag, setActiveFlag] = React.useState<FlagFilter>(null)
  const [metric, setMetric] = React.useState<MetricKey>('tensi')
  const [queryInput, setQueryInput] = React.useState('')
  const [search, setSearch] = React.useState('')
  const [paretoHover, setParetoHover] = React.useState<number | null>(null)
  const [trendHover, setTrendHover] = React.useState<number | null>(null)

  React.useEffect(() => {
    const t = window.setTimeout(() => setSearch(queryInput.trim()), 300)
    return () => window.clearTimeout(t)
  }, [queryInput])

  const start = mode === 'daily' ? (dayFrom <= dayTo ? dayFrom : dayTo) : monthStart
  const end = mode === 'daily' ? (dayFrom <= dayTo ? dayTo : dayFrom) : monthEnd
  const rangeLabel = `${formatDayShort(start)} – ${formatDayShort(end)}`

  const baseFilters = React.useMemo(
    () => ({ start, end, area, customer, personel }),
    [start, end, area, customer, personel],
  )
  const checkFilters: TenkoCheckFilters = React.useMemo(
    () => ({ ...baseFilters, flag: activeFlag ?? undefined, search: search || undefined }),
    [baseFilters, activeFlag, search],
  )

  const { kpi, loading: kpiLoading } = useTenkoKpi(baseFilters)
  const { points: trendPoints, loading: trendLoading } = useTenkoTrend(baseFilters)
  const { rows: paretoRows, loading: paretoLoading } = useTenkoPareto(baseFilters)
  const { rows: causeRows, loading: causesLoading } = useTenkoCauses(baseFilters)
  const { rows: statusRows, loading: statusLoading } = useTenkoStatus(baseFilters)
  const { rows: checkRows, total: checkTotal, loading: checksLoading, loadMore } = useTenkoChecks(checkFilters)
  const options = useTenkoOptions()

  const hasActiveFilters = area !== 'semua' || customer !== 'semua' || personel !== 'semua' || activeFlag !== null || search !== ''

  const resetFilters = React.useCallback(() => {
    setArea('semua')
    setCustomer('semua')
    setPersonel('semua')
    setActiveFlag(null)
    setQueryInput('')
    setSearch('')
    setMode('daily')
    setDayFrom(toIsoLocal(addDaysLocal(todayLocal(), -29)))
    setDayTo(toIsoLocal(todayLocal()))
  }, [])

  const applyPreset = (key: PresetKey) => {
    const r = presetRange(key)
    if (key === 'bulan-lalu') {
      setMode('monthly')
      setMonthStart(r.start)
      setMonthEnd(r.end)
    } else {
      setMode('daily')
      setDayFrom(r.start)
      setDayTo(r.end)
    }
  }

  const activePreset: PresetKey | null = (() => {
    for (const p of DATE_PRESETS) {
      const r = presetRange(p.key)
      if (r.start === start && r.end === end) return p.key
    }
    return null
  })()

  const toggleFlag = (flag: Exclude<FlagFilter, null>) => {
    setActiveFlag((prev) => (prev === flag ? null : flag))
  }

  const paretoData = React.useMemo(() => {
    const totalAbn = paretoRows.reduce((s, r) => s + r.total, 0)
    let cum = 0
    return paretoRows.map((r) => {
      cum += r.total
      return { ...r, kumulatif: totalAbn > 0 ? Math.round((cum / totalAbn) * 1000) / 10 : 0 }
    })
  }, [paretoRows])

  const causesMax = Math.max(1, ...causeRows.map((r) => r.total))
  const statusTotal = statusRows.reduce((s, r) => s + r.total, 0)
  const okCount = statusRows.find((r) => r.hasil === 'OK')?.total ?? 0
  const okPct = statusTotal > 0 ? Math.round((okCount / statusTotal) * 1000) / 10 : 0
  const metricCfg = METRICS[metric]
  const trendData = trendPoints.map((p) => ({
    ...p,
    abnormal: p[metricCfg.barField],
    pct_fatigue: p.total > 0 ? Math.round((p.abn_fatigue / p.total) * 1000) / 10 : 0,
    pct_mata: p.total > 0 ? Math.round((p.abn_mata / p.total) * 1000) / 10 : 0,
  }))
  const tickStyle = { fill: 'var(--text-soft)', fontSize: 11 } as const

  // Fade-in stagger per batang + redup saat hover (pola Eco Driving / Planning)
  const renderParetoShape = (props: BarShapeProps) => (
    <motion.g
      key={`pareto-${props.index}`}
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: paretoHover === null || paretoHover === props.index ? 1 : 0.35 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, delay: prefersReducedMotion ? 0 : Math.min(props.index, 24) * 0.015 }}
    >
      <Rectangle
        x={props.x} y={props.y} width={props.width} height={props.height}
        radius={props.radius} fill={props.fill} isAnimationActive={false}
        onClick={props.onClick} onMouseEnter={props.onMouseEnter} onMouseLeave={props.onMouseLeave}
      />
    </motion.g>
  )

  const renderTrendShape = (props: BarShapeProps) => (
    <motion.g
      key={`trend-${props.index}`}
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

  const scoreCards = [
    {
      key: null as FlagFilter,
      label: 'Total Checkup',
      value: kpiLoading ? '…' : kpi.total.toLocaleString('id-ID'),
      sub: `OK ${kpi.layak.toLocaleString('id-ID')} · FWR ${kpi.perhatian.toLocaleString('id-ID')}`,
      Icon: ClipboardCheck,
      color: 'var(--accent)',
    },
    {
      key: 'tensi' as FlagFilter,
      label: 'Abnormal Tensi',
      value: kpiLoading ? '…' : kpi.abnormal_tensi.toLocaleString('id-ID'),
      sub: kpi.total > 0 ? `${Math.round((kpi.abnormal_tensi / kpi.total) * 1000) / 10}% dari checkup` : '—',
      Icon: HeartPulse,
      color: 'var(--danger)',
    },
    {
      key: 'suhu' as FlagFilter,
      label: 'Suhu Abnormal',
      value: kpiLoading ? '…' : kpi.abnormal_suhu.toLocaleString('id-ID'),
      sub: 'Di luar 35,5–37,5 °C',
      Icon: Thermometer,
      color: 'var(--warning)',
    },
    {
      key: 'alkohol' as FlagFilter,
      label: 'Alkohol Terdeteksi',
      value: kpiLoading ? '…' : kpi.alkohol_n.toLocaleString('id-ID'),
      sub: 'Kadar tercatat > 0',
      Icon: FlaskConical,
      color: 'var(--eco-overspeed)',
    },
    {
      key: 'ng' as FlagFilter,
      label: 'NG',
      value: kpiLoading ? '…' : kpi.tidak_layak.toLocaleString('id-ID'),
      sub: 'Tidak layak berangkat',
      Icon: OctagonAlert,
      color: 'var(--danger)',
    },
  ]

  return (
    <div className="fleetora-eco-page">
      <div className="fleetora-module-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Dashboard Tenko</h1>
          <p className="fleetora-muted mt-1 text-[11px]">
            Hasil pemeriksaan kesehatan driver &amp; assistant — sheet lama dan input web digabung · {rangeLabel}
          </p>
        </div>
      </div>

      <section className="fleetora-eco-filterbar" aria-label="Filter dashboard tenko">
        <Tabs value={mode} onValueChange={(v) => setMode(v as PeriodMode)}>
          <TabsList aria-label="Mode periode tenko" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="daily">Harian</TabsTrigger>
            <TabsTrigger value="monthly">Bulanan</TabsTrigger>
          </TabsList>
        </Tabs>
        {mode === 'daily' ? (
          <DateRangePicker
            start={dayFrom <= dayTo ? dayFrom : dayTo}
            end={dayFrom <= dayTo ? dayTo : dayFrom}
            onChange={(s, e) => {
              setDayFrom(s)
              setDayTo(e)
            }}
            ariaLabel="Rentang tanggal tenko"
            numberOfMonths={1}
          />
        ) : (
          <DateMonthPicker
            value={monthStart}
            onChange={(s, e) => {
              setMonthStart(s)
              setMonthEnd(e)
            }}
            ariaLabel="Bulan tenko"
          />
        )}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter cepat tanggal">
          {DATE_PRESETS.map((preset) => (
            <Button
              key={preset.key}
              type="button"
              size="sm"
              variant={activePreset === preset.key ? 'secondary' : 'ghost'}
              aria-pressed={activePreset === preset.key}
              onClick={() => applyPreset(preset.key)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
        <SelectMenu
          ariaLabel="Filter area"
          value={area}
          onChange={setArea}
          options={[{ value: 'semua', label: 'Semua area' }, ...options.areas]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter customer"
          value={customer}
          onChange={setCustomer}
          options={[{ value: 'semua', label: 'Semua customer' }, ...options.customers]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter personel"
          value={personel}
          onChange={setPersonel}
          options={[
            { value: 'semua', label: 'Semua personel' },
            { value: 'driver', label: 'Driver saja' },
            { value: 'assistant', label: 'Assistant saja' },
          ]}
          size="sm"
        />
        {activeFlag && (
          <span className="fleetora-actchip">
            <span>
              {activeFlag === 'tensi' ? 'Tensi abnormal saja' : activeFlag === 'suhu' ? 'Suhu abnormal saja' : activeFlag === 'alkohol' ? 'Alkohol terdeteksi' : 'NG saja'}
            </span>
            <button type="button" aria-label="Hapus filter kartu skor" onClick={() => setActiveFlag(null)}>
              <OctagonAlert size={12} aria-hidden="true" />
            </button>
          </span>
        )}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Reset filter
          </Button>
        )}
      </section>

      <Reveal index={1}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Ringkasan tenko">
          {scoreCards.map((card, i) => {
            const Icon = card.Icon
            const isActive = card.key !== null && activeFlag === card.key
            return (
              <Reveal key={card.label} index={Math.min(i + 1, 5)}>
                <article
                  className={`fleetora-kpi-box fleetora-eco-score-card${card.key ? ' is-clickable' : ''}${isActive ? ' is-active' : ''}`}
                  style={{ height: '100%' }}
                  role={card.key ? 'button' : undefined}
                  tabIndex={card.key ? 0 : undefined}
                  aria-pressed={card.key ? isActive : undefined}
                  aria-label={card.key ? `Saring tabel detail: ${card.label}` : undefined}
                  onClick={card.key ? () => toggleFlag(card.key as Exclude<FlagFilter, null>) : undefined}
                  onKeyDown={
                    card.key
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            toggleFlag(card.key as Exclude<FlagFilter, null>)
                          }
                        }
                      : undefined
                  }
                >
                  <div className="fleetora-eco-score-top">
                    <span className="fleetora-eco-score-icon" style={{ color: card.color }}>
                      <Icon size={17} strokeWidth={1.9} />
                    </span>
                  </div>
                  <span className="fleetora-muted mt-3 block text-[10px] font-semibold tracking-wide uppercase">{card.label}</span>
                  <b className="fleetora-kpi-number mt-2 block text-2xl tabular-nums">{card.value}</b>
                  <small className="fleetora-muted mt-1 block text-[10px]">{card.sub}</small>
                </article>
              </Reveal>
            )
          })}
        </div>
      </Reveal>

      <Reveal index={2}>
        <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
          <Card className="fleetora-eco-card overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
              <div className="min-w-0">
                <CardTitle className="text-[15px]">Pareto Abnormalitas</CardTitle>
                <CardDescription className="mt-1.5">
                  Semua jenis temuan kesehatan, terurut terbanyak — garisnya kumulatif terhadap total temuan.
                </CardDescription>
              </div>
              <Badge variant="neutral">{rangeLabel}</Badge>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {paretoLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 240 }} aria-hidden="true" />
              ) : paretoData.length === 0 ? (
                <div className="fleetora-violations-empty" style={{ minHeight: 240 }}>
                  <b>Tidak ada abnormalitas tercatat.</b>
                  <small>Pada periode dan filter ini semua pemeriksaan bersih.</small>
                </div>
              ) : (
                <ChartContainer config={PARETO_CONFIG} className="h-[240px] w-full">
                  <ComposedChart data={paretoData} layout="vertical" margin={{ top: 4, right: 56, bottom: 0, left: 0 }} onMouseLeave={() => setParetoHover(null)}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" tickLine={false} axisLine={false} tick={tickStyle} allowDecimals={false} />
                    <YAxis yAxisId="left" type="category" dataKey="kategori" width={150} tickLine={false} axisLine={false} tick={{ ...tickStyle, fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" width={44} tickLine={false} axisLine={false} tick={tickStyle} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => (name === 'Kumulatif %' ? `${Number(value ?? 0)}%` : `${Number(value ?? 0).toLocaleString('id-ID')} kasus`)} />} />
                    <Bar
                      yAxisId="left"
                      dataKey="total"
                      name="Kasus"
                      fill="var(--accent)"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={26}
                      isAnimationActive={false}
                      shape={renderParetoShape}
                      onMouseEnter={(_, index) => setParetoHover(index)}
                    />
                    <Line yAxisId="right" type="monotone" dataKey="kumulatif" name="Kumulatif %" stroke="var(--text-muted)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </ComposedChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <Card className="fleetora-eco-card overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-[15px]">Cause Breakdown</CardTitle>
              <CardDescription className="mt-1.5">Rincian penyebab di balik temuan.</CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {causesLoading ? (
                <div className="grid gap-2" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="fleetora-skeleton fleetora-skeleton-line" style={{ width: `${88 - i * 10}%` }} />
                  ))}
                </div>
              ) : causeRows.length === 0 ? (
                <div className="fleetora-violations-empty" style={{ minHeight: 180 }}>
                  <b>Tidak ada penyebab abnormal.</b>
                  <small>Semua pemeriksaan pada periode ini bersih.</small>
                </div>
              ) : (
                <div className="grid gap-3">
                  {causeRows.map((row, i) => (
                    <div key={row.kategori}>
                      <div className="flex items-baseline justify-between gap-3 text-[11px]">
                        <span className="text-[var(--text-muted)]">{row.kategori}</span>
                        <b className="tabular-nums text-[var(--text-primary)]">{row.total.toLocaleString('id-ID')}</b>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: 'var(--accent)' }}
                          initial={prefersReducedMotion ? false : { width: 0 }}
                          animate={{ width: `${Math.max(2, (row.total / causesMax) * 100)}%` }}
                          transition={{ duration: prefersReducedMotion ? 0.01 : 0.5, delay: prefersReducedMotion ? 0 : i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </Reveal>

      <Reveal index={3}>
        <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
          <Card className="fleetora-eco-card overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
              <div className="min-w-0">
                <CardTitle className="text-[15px]">Analisis {metricCfg.label} per Hari</CardTitle>
                <CardDescription className="mt-1.5">
                  Batang = jumlah abnormal metrik terpilih per hari · garis = rata-ratanya. {metricCfg.note}
                </CardDescription>
              </div>
              <Tabs value={metric} onValueChange={(v) => setMetric(v as MetricKey)}>
                <TabsList aria-label="Metrik vital tenko" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
                  {(Object.keys(METRICS) as MetricKey[]).map((key) => (
                    <TabsTrigger key={key} value={key}>
                      {METRICS[key].label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {trendLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 260 }} aria-hidden="true" />
              ) : (
                <ChartContainer config={TREND_CONFIG} className="h-[260px] w-full">
                  <ComposedChart data={trendData} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} onMouseLeave={() => setTrendHover(null)}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} tick={tickStyle} />
                    <YAxis yAxisId="left" width={44} tickLine={false} axisLine={false} tick={tickStyle} allowDecimals={false} />
                    <YAxis yAxisId="right" orientation="right" width={52} tickLine={false} axisLine={false} tick={tickStyle} domain={['auto', 'auto']} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar
                      yAxisId="left"
                      dataKey="abnormal"
                      name="Abnormal"
                      fill="var(--danger)"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={26}
                      isAnimationActive={false}
                      shape={renderTrendShape}
                      onMouseEnter={(_, index) => setTrendHover(index)}
                    />
                    {metricCfg.lines.map((line) => (
                      <Line
                        key={line.key}
                        yAxisId="right"
                        type="monotone"
                        dataKey={line.key}
                        name={String(TREND_CONFIG[line.key]?.label ?? line.key)}
                        stroke={line.color}
                        strokeWidth={2.2}
                        dot={false}
                        connectNulls
                        isAnimationActive={false}
                      />
                    ))}
                  </ComposedChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <Card className="fleetora-eco-card overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-[15px]">Hasil Pemeriksaan</CardTitle>
              <CardDescription className="mt-1.5">OK, Fit With Restriction, dan NG.</CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {statusLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 240 }} aria-hidden="true" />
              ) : statusRows.length === 0 ? (
                <div className="fleetora-violations-empty" style={{ minHeight: 240 }}>
                  <b>Belum ada data hasil.</b>
                  <small>Coba periode atau filter lain.</small>
                </div>
              ) : (
                <>
                  <div className="relative mx-auto h-[190px] w-full max-w-[260px]">
                    <ChartContainer config={{}} className="h-full w-full">
                      <PieChart>
                        <Pie data={statusRows} dataKey="total" nameKey="hasil" innerRadius="62%" outerRadius="88%" paddingAngle={2} isAnimationActive={false}>
                          {statusRows.map((row) => (
                            <Cell key={row.hasil} fill={HASIL_COLORS[row.hasil] ?? 'var(--accent)'} />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent formatter={(value) => `${Number(value ?? 0).toLocaleString('id-ID')} cek`} />} />
                      </PieChart>
                    </ChartContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
                      <b className="font-heading text-[26px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
                        {okPct.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%
                      </b>
                      <span className="mt-1 text-[10px] font-semibold tracking-wide text-[var(--text-muted)] uppercase">OK</span>
                      <span className="mt-0.5 text-[10px] tabular-nums text-[var(--text-soft)]">{statusTotal.toLocaleString('id-ID')} cek</span>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-1.5">
                    {statusRows.map((row) => (
                      <div key={row.hasil} className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-2 text-[var(--text-muted)]">
                          <i className="size-2 rounded-full" style={{ background: HASIL_COLORS[row.hasil] ?? 'var(--accent)' }} aria-hidden="true" />
                          {hasilLabel(row.hasil)}
                        </span>
                        <b className="tabular-nums text-[var(--text-primary)]">
                          {row.total.toLocaleString('id-ID')} · {statusTotal > 0 ? Math.round((row.total / statusTotal) * 1000) / 10 : 0}%
                        </b>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </Reveal>

      <Reveal index={4}>
        <Card className="fleetora-violations-card overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Detail Pemeriksaan</CardTitle>
              <CardDescription className="mt-1.5">
                Sheet = pemeriksaan kesehatan · Web = checksheet gatepass. Klik kartu skor untuk menyaring tabel.
              </CardDescription>
            </div>
            <label className="fleetora-search-field">
              <Search size={13} aria-hidden="true" />
              <input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Cari nama, plat, rute…"
                aria-label="Cari detail pemeriksaan tenko"
              />
            </label>
          </CardHeader>
          <CardContent className="px-2 pb-2 sm:px-3">
            <div className="fleetora-table-wrap" style={{ border: 0, background: 'transparent' }}>
              <table className="fleetora-module-table fleetora-planning-table">
                <thead>
                  <tr>
                    <th>Tanggal / Sumber</th><th>Personel</th><th>Armada</th><th>Area / Customer</th>
                    <th>Tensi</th><th>Denyut</th><th>Suhu</th><th>Tidur</th><th>Alkohol</th><th>Hasil</th><th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {checksLoading && checkRows.length === 0 ? (
                    <tr><td colSpan={11}><div className="fleetora-skeleton fleetora-skeleton-line" style={{ margin: '10px 4px' }} aria-hidden="true" /></td></tr>
                  ) : checkRows.map((row: TenkoCheckRow, i: number) => {
                    const tensiAbn = (row.sistolik ?? 0) >= 130 || (row.diastolik ?? 0) >= 85 || (row.sistolik !== null && row.sistolik < 90)
                    return (
                      <tr
                        key={`${row.src}-${row.tanggal}-${row.driver_name}-${i}`}
                        onClick={() => onNotify?.(row.driver_name, `${row.tanggal} · ${row.nopol || '—'} · ${hasilLabel(row.hasil)}`, row.hasil === 'NG' ? 'danger' : row.hasil === 'FIT_WITH_RESTRICTION' ? 'warning' : 'success')}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          {formatDayShort(row.tanggal)}
                          <br />
                          <Badge variant={row.src === 'web' ? 'info' : 'neutral'}>{row.src === 'web' ? 'Web' : 'Sheet'}</Badge>
                        </td>
                        <td>
                          <span className="flex items-center gap-2">
                            <DriverAvatar url={row.avatar} name={row.driver_name || '—'} size={30} />
                            <span>
                              <b>{row.driver_name || '—'}</b>
                              <br />
                              <small className="fleetora-muted">{row.is_assistant ? 'Assistant' : 'Driver'}{row.shift ? ` · ${row.shift}` : ''}</small>
                            </span>
                          </span>
                        </td>
                        <td><b>{row.nopol || '—'}</b><br /><small className="fleetora-muted">{row.rute || '—'}</small></td>
                        <td>{row.area || '—'}<br /><small className="fleetora-muted">{row.customer || '—'}</small></td>
                        <td>
                          <b style={tensiAbn ? { color: 'var(--danger)' } : undefined}>
                            {row.sistolik !== null && row.diastolik !== null ? `${row.sistolik}/${row.diastolik}` : '—'}
                          </b>
                        </td>
                        <td>{row.denyut ?? '—'}</td>
                        <td>{row.suhu !== null ? `${Number(row.suhu).toLocaleString('id-ID')}°` : '—'}</td>
                        <td>{row.tidur !== null && row.tidur !== undefined ? `${Number(row.tidur).toLocaleString('id-ID')} jam` : '—'}</td>
                        <td style={(row.alkohol ?? 0) > 0 ? { color: 'var(--danger)' } : undefined}>{row.alkohol ?? '—'}</td>
                        <td>
                          <Badge variant={hasilBadgeVariant(row.hasil)}>
                            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                            {hasilLabel(row.hasil)}
                          </Badge>
                        </td>
                        <td>{row.fail_reason || row.fatigue || row.mata || '—'}</td>
                      </tr>
                    )
                  })}
                  {!checksLoading && checkRows.length === 0 && (
                    <tr><td className="fleetora-empty-state" colSpan={11}>Tidak ada pemeriksaan yang cocok dengan filter ini.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <p className="fleetora-violations-foot-note">
              Menampilkan <b>{checkRows.length}</b> dari <b>{checkTotal.toLocaleString('id-ID')}</b> pemeriksaan hasil filter · WIB
            </p>
            <Button variant="secondary" size="sm" onClick={loadMore} disabled={checksLoading || checkRows.length >= checkTotal}>
              {checksLoading ? 'Memuat…' : 'Muat lebih banyak'}
            </Button>
          </div>
        </Card>
      </Reveal>
    </div>
  )
}

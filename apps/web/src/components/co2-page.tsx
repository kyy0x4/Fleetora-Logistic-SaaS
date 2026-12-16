import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  Area, Bar, CartesianGrid, ComposedChart, LabelList, Line, Rectangle, ReferenceLine, XAxis, YAxis, type BarShapeProps,
} from 'recharts'
import { CloudFog, PiggyBank, Route, TreePine } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { DateRangePicker } from '@/components/ui/date-picker'
import { Reveal } from '@/components/ui/reveal'
import { SelectMenu } from '@/components/ui/select-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCo2Areas, useCo2Summary, useCo2Trend } from '@/components/dashboard/hooks'

type Granularity = 'daily' | 'weekly' | 'monthly' | 'quarterly'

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
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

function fmtTon(kg: number): string {
  return `${(kg / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`
}

const TREND_AKTUAL_CONFIG: ChartConfig = {
  aktualTon: { label: 'Emisi Aktual', color: 'var(--accent)' },
  ma3: { label: 'Rata-rata 3 periode', color: 'var(--info)' },
}

const CO2_CONFIG: ChartConfig = {
  ritase: { label: 'Ritase', color: 'var(--accent)' },
  bekasiActual: { label: 'Bekasi Aktual', color: '#d98a2b' },
  bekasiSim: { label: 'Simulasi Bekasi', color: '#e5487d' },
  karawang: { label: 'Karawang Aktual', color: '#3b82c4' },
  aktual: { label: 'Aktual (estimasi)', color: 'var(--accent)' },
}

const SIMULATION_START = '2024-10-01'

export function Co2Page() {
  const prefersReducedMotion = useReducedMotion()
  const [granularity, setGranularity] = React.useState<Granularity>('monthly')
  const [start, setStart] = React.useState('2024-01-01')
  const [end, setEnd] = React.useState(() => toIsoLocal(todayLocal()))
  const [area, setArea] = React.useState('TMMIN')
  const [barHover, setBarHover] = React.useState<number | null>(null)

  const filters = React.useMemo(
    () => ({ start, end, area, granularity }),
    [start, end, area, granularity],
  )
  const { summary, loading: summaryLoading } = useCo2Summary(filters)
  const { points: trendPoints, loading: trendLoading } = useCo2Trend(filters)
  const areaOptions = useCo2Areas()

  const isTmmin = area === 'TMMIN'
  const rangeLabel = `${formatDayShort(start)} – ${formatDayShort(end)}`
  const treesEquivalent = Math.round(summary.co2_aktual_kg / 21)

  const chartData = React.useMemo(
    () =>
      trendPoints.map((p) => {
        const bekasiTon = Math.round((p.co2_bekasi_kg / 1000) * 10) / 10
        const karawangTon = Math.round((p.co2_karawang_kg / 1000) * 10) / 10
        const isEraKarawang = p.bucket >= SIMULATION_START
        return {
          ...p,
          bekasiActual: isTmmin && !isEraKarawang ? bekasiTon : null,
          bekasiSim: isTmmin && isEraKarawang ? bekasiTon : null,
          karawang: isTmmin ? (isEraKarawang ? karawangTon : null) : karawangTon,
          gap: isTmmin && isEraKarawang ? Math.max(0, Math.round((bekasiTon - karawangTon) * 10) / 10) : null,
        }
      }),
    [trendPoints, isTmmin],
  )

  const era = React.useMemo(() => {
    let bekasiActual = 0
    let bekasiSim = 0
    let karawang = 0
    for (const p of trendPoints) {
      if (p.bucket < SIMULATION_START) bekasiActual += p.co2_bekasi_kg
      else {
        bekasiSim += p.co2_bekasi_kg
        karawang += p.co2_karawang_kg
      }
    }
    return { bekasiActual, bekasiSim, karawang, reduction: bekasiSim - karawang }
  }, [trendPoints])

  const trendAktualData = React.useMemo(() => {
    const withAktual = chartData.map((p) => ({
      ...p,
      aktualTon: p.bucket < SIMULATION_START ? (p.bekasiActual ?? p.bekasiSim ?? 0) : (p.karawang ?? p.bekasiSim ?? 0),
    }))
    return withAktual.map((p, i) => {
      const win = withAktual.slice(Math.max(0, i - 1), i + 2)
      const ma3 = Math.round((win.reduce((sum, x) => sum + x.aktualTon, 0) / win.length) * 10) / 10
      return { ...p, ma3 }
    })
  }, [chartData])

  const simStartBucket = chartData.find((p) => p.bucket >= SIMULATION_START)?.bucket

  const renderRitaseShape = (props: BarShapeProps) => (
    <motion.g
      key={`co2-ritase-${props.index}`}
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: barHover === null || barHover === props.index ? 1 : 0.35 }}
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
      label: 'Total CO₂',
      value: summaryLoading ? '…' : fmtTon(summary.co2_aktual_kg),
      sub: `${summary.co2_aktual_kg.toLocaleString('id-ID')} kg · ${rangeLabel}`,
      Icon: CloudFog,
      color: 'var(--accent)',
    },
    {
      label: 'Trees Equivalent',
      value: summaryLoading ? '…' : `${treesEquivalent.toLocaleString('id-ID')} pohon`,
      sub: 'Serapan 21 kg CO₂ per pohon per tahun',
      Icon: TreePine,
      color: 'var(--success)',
    },
    {
      label: 'Ritase Terhitung',
      value: summaryLoading ? '…' : summary.ritase.toLocaleString('id-ID'),
      sub: `Area ${area === 'semua' ? 'semua' : area} · trip tercatat`,
      Icon: Route,
      color: 'var(--info)',
    },
    {
      label: 'Penghematan vs Bekasi',
      value: !isTmmin ? '—' : summaryLoading ? '…' : fmtTon(Math.max(0, era.reduction)),
      sub: isTmmin ? 'Era Karawang (Okt 2024–sekarang)' : 'Khusus area TMMIN',
      Icon: PiggyBank,
      color: 'var(--success)',
    },
  ]

  const eraChips = [
    { label: 'Bekasi Aktual (Jan–Sep 2024)', value: fmtTon(era.bekasiActual), dashed: false, color: '#d98a2b' },
    { label: 'Simulasi Bekasi (Okt 2024–sekarang)', value: fmtTon(era.bekasiSim), dashed: true, color: '#e5487d' },
    { label: 'Era Karawang (aktual)', value: fmtTon(era.karawang), dashed: false, color: '#3b82c4' },
    { label: 'Penghematan CO₂', value: fmtTon(Math.max(0, era.reduction)), dashed: true, color: '#e5487d' },
  ]

  return (
    <div className="fleetora-eco-page">
      <div className="fleetora-module-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Emisi CO₂</h1>
          <p className="fleetora-muted mt-1 text-[11px]">
            Estimasi emisi ritase dari jurnal trip × faktor per tujuan — dibandingkan dengan skenario pool Bekasi · {rangeLabel}
          </p>
        </div>
      </div>

      <section className="fleetora-eco-filterbar" aria-label="Filter emisi CO2">
        <Tabs value={granularity} onValueChange={(v) => setGranularity(v as Granularity)}>
          <TabsList aria-label="Granularitas tren emisi" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="daily">Harian</TabsTrigger>
            <TabsTrigger value="weekly">Mingguan</TabsTrigger>
            <TabsTrigger value="monthly">Bulanan</TabsTrigger>
            <TabsTrigger value="quarterly">Kuartal</TabsTrigger>
          </TabsList>
        </Tabs>
        <DateRangePicker
          start={start}
          end={end}
          onChange={(s, e) => {
            setStart(s)
            setEnd(e)
          }}
          ariaLabel="Rentang tanggal emisi"
          numberOfMonths={1}
        />
        <SelectMenu
          ariaLabel="Filter area emisi"
          value={area}
          onChange={setArea}
          options={[{ value: 'semua', label: 'Semua area' }, ...areaOptions]}
          size="sm"
        />
      </section>

      <Reveal index={1}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan emisi CO2">
          {scoreCards.map((card, i) => {
            const Icon = card.Icon
            return (
              <Reveal key={card.label} index={Math.min(i + 1, 4)}>
                <article className="fleetora-kpi-box fleetora-eco-score-card" style={{ height: '100%' }}>
                  <div className="fleetora-eco-score-top">
                    <span className="fleetora-eco-score-icon" style={{ color: card.color }}>
                      <Icon size={17} strokeWidth={1.9} />
                    </span>
                  </div>
                  <span className="fleetora-muted mt-3 block text-[10px] font-semibold tracking-wide uppercase">{card.label}</span>
                  <b className="fleetora-kpi-number mt-2 block text-2xl tabular-nums">{card.value}</b>
                  <small className="fleetora-muted mt-1 block text-[10px] leading-4">{card.sub}</small>
                </article>
              </Reveal>
            )
          })}
        </div>
      </Reveal>

      {isTmmin && (
        <Reveal index={2}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Era Bekasi dan Karawang">
            {eraChips.map((chip) => (
              <div
                key={chip.label}
                className="rounded-2xl px-4 py-3.5"
                style={{
                  border: `1px ${chip.dashed ? 'dashed' : 'solid'} ${chip.color}`,
                  background: 'var(--surface)',
                }}
              >
                <span className="block text-[10px] font-bold tracking-wide uppercase" style={{ color: chip.color }}>
                  {chip.label}
                </span>
                <b className="mt-1.5 block text-[19px] tabular-nums" style={{ color: chip.color }}>
                  {summaryLoading || trendLoading ? '…' : chip.value}
                </b>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal index={3}>
        <Card className="fleetora-eco-card overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Tren Emisi CO₂ per {granularity === 'daily' ? 'Hari' : granularity === 'weekly' ? 'Minggu' : granularity === 'quarterly' ? 'Kuartal' : 'Bulan'}</CardTitle>
              <CardDescription className="mt-1.5">
                Batang = total emisi aktual per periode (ton) · garis = rata-rata bergerak 3 periode. Era pool mengikuti tanggal trip.
              </CardDescription>
            </div>
            <Badge variant="neutral">{rangeLabel}</Badge>
          </CardHeader>
          <CardContent className="px-5 pb-3">
            {trendLoading ? (
              <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 280 }} aria-hidden="true" />
            ) : trendAktualData.length === 0 ? (
              <div className="fleetora-violations-empty" style={{ minHeight: 280 }}>
                <b>Belum ada data emisi.</b>
                <small>Coba rentang atau area lain.</small>
              </div>
            ) : (
              <ChartContainer config={TREND_AKTUAL_CONFIG} className="h-[280px] w-full">
                <ComposedChart data={trendAktualData} margin={{ top: 22, right: 12, bottom: 0, left: 0 }} onMouseLeave={() => setBarHover(null)}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tick={{ fill: 'var(--text-soft)', fontSize: 11 }} />
                  <YAxis width={56} tickLine={false} axisLine={false} tick={{ fill: 'var(--text-soft)', fontSize: 11 }} tickFormatter={(v: number) => `${v} ton`} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => (name === 'Ritase' ? `${Number(value ?? 0).toLocaleString('id-ID')} ritase` : `${Number(value ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`)} />} />
                  <Bar
                    dataKey="aktualTon"
                    name="Emisi Aktual"
                    fill="var(--accent)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={30}
                    isAnimationActive={false}
                    shape={renderRitaseShape}
                    onMouseEnter={(_, index) => setBarHover(index)}
                  >
                    <LabelList dataKey="aktualTon" position="top" fill="var(--text-muted)" fontSize={10} formatter={(value) => Number(value ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} />
                  </Bar>
                  <Line type="monotone" dataKey="ma3" name="Rata-rata 3 periode" stroke="var(--info)" strokeWidth={2.2} dot={false} animationDuration={1200} />
                </ComposedChart>
              </ChartContainer>
            )}
          </CardContent>
          <div className="fleetora-trend-legend px-5 pb-4" aria-hidden="true">
            <span><i style={{ background: 'var(--accent)' }} /> Emisi aktual (ton)</span>
            <span><i style={{ background: 'var(--info)' }} /> Rata-rata 3 periode</span>
          </div>
        </Card>
      </Reveal>

      {isTmmin && (
        <Reveal index={4}>
          <Card className="fleetora-eco-card overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
              <div className="min-w-0">
                <CardTitle className="text-[15px]">Perbandingan Pool Bekasi vs Karawang</CardTitle>
                <CardDescription className="mt-1.5">
                  Bekasi aktual sampai Sep 2024, lalu simulasi Bekasi dibandingkan Karawang aktual — area pink adalah selisih penghematan.
                </CardDescription>
              </div>
              <Badge variant="neutral">{rangeLabel}</Badge>
            </CardHeader>
            <CardContent className="px-5 pb-3">
              {trendLoading ? (
                <div className="fleetora-skeleton fleetora-eco-chart-skeleton" style={{ height: 300 }} aria-hidden="true" />
              ) : chartData.length === 0 ? (
                <div className="fleetora-violations-empty" style={{ minHeight: 300 }}>
                  <b>Belum ada data perbandingan.</b>
                  <small>Coba rentang lain.</small>
                </div>
              ) : (
                <ChartContainer config={CO2_CONFIG} className="h-[300px] w-full">
                  <ComposedChart data={chartData} margin={{ top: 22, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tick={{ fill: 'var(--text-soft)', fontSize: 11 }} />
                    <YAxis yAxisId="ton" width={64} tickLine={false} axisLine={false} tick={{ fill: 'var(--text-soft)', fontSize: 11 }} tickFormatter={(v: number) => `${v} ton`} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, name) => {
                            if (name === 'Ritase') return `${Number(value ?? 0).toLocaleString('id-ID')} ritase`
                            return `${Number(value ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`
                          }}
                        />
                      }
                    />
                    {simStartBucket && (
                      <ReferenceLine
                        yAxisId="ton"
                        x={chartData.find((p) => p.bucket === simStartBucket)?.label}
                        stroke="var(--success)"
                        strokeDasharray="4 4"
                        label={{ value: 'Mulai simulasi (Okt 2024)', position: 'insideTopLeft', fill: 'var(--success)', fontSize: 10 }}
                      />
                    )}
                    <Area yAxisId="ton" type="monotone" dataKey="karawang" name="Karawang Aktual" stackId="co2gap" stroke="#3b82c4" strokeWidth={2.4} fill="#3b82c4" fillOpacity={0.14} connectNulls={false} dot={false} animationDuration={1200} />
                    {chartData.some((p) => p.gap !== null && p.gap > 0) && (
                      <Area yAxisId="ton" type="monotone" dataKey="gap" name="Selisih penghematan" stackId="co2gap" stroke="none" fill="#e5487d" fillOpacity={0.16} connectNulls={false} dot={false} legendType="none" animationDuration={1200} />
                    )}
                    <Line yAxisId="ton" type="monotone" dataKey="bekasiActual" name="Bekasi Aktual" stroke="#d98a2b" strokeWidth={2.4} dot={false} connectNulls={false} animationDuration={1200}>
                      <LabelList dataKey="bekasiActual" position="top" fill="#d98a2b" fontSize={10} formatter={(value) => `${Number(value ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`} />
                    </Line>
                    <Line yAxisId="ton" type="monotone" dataKey="bekasiSim" name="Simulasi Bekasi" stroke="#e5487d" strokeWidth={2.2} strokeDasharray="6 4" dot={false} connectNulls={false} animationDuration={1200}>
                      <LabelList dataKey="bekasiSim" position="top" fill="#e5487d" fontSize={10} formatter={(value) => `${Number(value ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`} />
                    </Line>
                    <Line yAxisId="ton" type="monotone" dataKey="karawang" name="Karawang Aktual" stroke="#3b82c4" strokeWidth={2.4} dot={false} connectNulls={false} animationDuration={1200}>
                      <LabelList dataKey="karawang" position="bottom" fill="#3b82c4" fontSize={10} formatter={(value) => `${Number(value ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`} />
                    </Line>
                  </ComposedChart>
                </ChartContainer>
              )}
            </CardContent>
            <div className="fleetora-trend-legend px-5 pb-2" aria-hidden="true">
              <span><i style={{ background: '#d98a2b' }} /> Bekasi Aktual (s/d Sep 2024)</span>
              <span><i style={{ background: '#e5487d' }} /> Simulasi Bekasi (Okt 2024–sekarang)</span>
              <span><i style={{ background: '#3b82c4' }} /> Karawang Aktual</span>
              <span><i style={{ background: 'rgba(229,72,125,.35)' }} /> Selisih penghematan</span>
            </div>
            <p className="fleetora-muted px-5 pb-4 text-[10px] leading-4">
              Faktor per ritase TMMIN — IKT: Bekasi 147 kg / Karawang 131,3 kg · PTB: Bekasi 268 kg / Karawang 171,5 kg
            </p>
          </Card>
        </Reveal>
      )}
    </div>
  )
}

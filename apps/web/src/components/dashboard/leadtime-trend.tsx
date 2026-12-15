import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, CircleGauge, Flag, Timer, TrendingDown, TrendingUp, Truck } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { LeadtimePoint, LeadtimeRangeKey } from './data'
import { useLeadtimeTrend } from './hooks'

const W = 760
const H = 280
const PAD = { top: 18, right: 18, bottom: 36, left: 46 }
const Y_MIN = 40
const Y_MAX = 100
const TARGET = 90

function smoothPath(points: { x: number; y: number }[]) {
  if (points.length < 2) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    const c1x = p1.x + ((p2.x - p0.x) / 6)
    const c1y = p1.y + ((p2.y - p0.y) / 6)
    const c2x = p2.x - ((p3.x - p1.x) / 6)
    const c2y = p2.y - ((p3.y - p1.y) / 6)
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

function buildGeometry(data: LeadtimePoint[]) {
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW
  const maxDelay = Math.max(...data.map((d) => d.delay), 1)
  const points = data.map((d, i) => ({
    x: PAD.left + i * stepX,
    y: PAD.top + ((Y_MAX - d.ontime) / (Y_MAX - Y_MIN)) * innerH,
  }))
  const line = smoothPath(points)
  const area = `${line} L ${points[points.length - 1].x} ${PAD.top + innerH} L ${points[0].x} ${PAD.top + innerH} Z`
  const targetY = PAD.top + ((Y_MAX - TARGET) / (Y_MAX - Y_MIN)) * innerH
  const ticks = [40, 60, 80, 100].map((v) => ({
    v,
    y: PAD.top + ((Y_MAX - v) / (Y_MAX - Y_MIN)) * innerH,
  }))
  const bars = data.map((d, i) => {
    const h = (d.delay / maxDelay) * innerH * 0.42
    return { x: points[i].x, h, y: PAD.top + innerH - h }
  })
  return { points, line, area, targetY, ticks, bars, innerH, stepX }
}

const RANGE_TABS: { key: LeadtimeRangeKey; label: string }[] = [
  { key: '7hari', label: '7 hari' },
  { key: '30hari', label: '30 hari' },
  { key: 'kuartal', label: 'Kuartal' },
]

export function LeadtimeTrendCard({ onOpen }: { onOpen: () => void }) {
  const prefersReducedMotion = useReducedMotion()
  const [range, setRange] = React.useState<LeadtimeRangeKey>('7hari')
  const [hover, setHover] = React.useState<number | null>(null)
  const wrapRef = React.useRef<HTMLDivElement>(null)

  const { points: data, loading: trendLoading } = useLeadtimeTrend(range)
  const geo = React.useMemo(() => buildGeometry(data), [data])

  const totalTrips = data.reduce((s, d) => s + d.trips, 0)
  const totalDelay = data.reduce((s, d) => s + d.delay, 0)
  const avgOntime = Math.round(data.reduce((s, d) => s + d.ontime, 0) / data.length)
  const best = data.reduce((b, d) => (d.ontime > b.ontime ? d : b), data[0])
  const vsTarget = avgOntime - TARGET
  const active = hover !== null ? data[hover] : null

  const handleMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const relX = ((event.clientX - rect.left) / rect.width) * W
    const innerW = W - PAD.left - PAD.right
    const idx = Math.round(((relX - PAD.left) / innerW) * (data.length - 1))
    setHover(Math.min(data.length - 1, Math.max(0, idx)))
  }

  const hoverPoint = hover !== null ? geo.points[hover] : null

  return (
    <Card className="fleetora-trend-card overflow-hidden">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-[15px]">Tren Leadtime Pengiriman</CardTitle>
          </div>
          <CardDescription className="mt-1.5">
            Persentase trip ontime per periode · toleransi 15 menit
          </CardDescription>
        </div>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          <Tabs
            value={range}
            onValueChange={(v) => {
              setRange(v as LeadtimeRangeKey)
              setHover(null)
            }}
          >
            <TabsList aria-label="Rentang tren leadtime" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
              {RANGE_TABS.map((t) => (
                <TabsTrigger key={t.key} value={t.key}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <button
            type="button"
            className="fleetora-panel-more"
            aria-label="Buka analitik leadtime"
            onClick={onOpen}
          >
            <ArrowUpRight size={15} />
          </button>
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-5">
        <div className="fleetora-trend-stats" aria-label="Ringkasan leadtime periode terpilih">
          <div>
            <span><CircleGauge size={13} aria-hidden="true" /> Ontime rata-rata</span>
            <strong>{trendLoading ? '—' : `${avgOntime}%`}</strong>
            <em className={vsTarget >= 0 ? 'is-positive' : 'is-negative'}>
              {vsTarget >= 0 ? <TrendingUp size={11} aria-hidden="true" /> : <TrendingDown size={11} aria-hidden="true" />}
              {vsTarget >= 0 ? '+' : ''}{vsTarget} vs target 90%
            </em>
          </div>
          <div>
            <span><Truck size={13} aria-hidden="true" /> Total trip selesai</span>
            <strong>{trendLoading ? '—' : totalTrips.toLocaleString('id-ID')}</strong>
            <em className="is-neutral">Periode {RANGE_TABS.find((t) => t.key === range)?.label}</em>
          </div>
          <div>
            <span><Timer size={13} aria-hidden="true" /> Delay</span>
            <strong>{trendLoading ? '—' : totalDelay}</strong>
            <em className="is-negative">{Math.round((totalDelay / Math.max(totalTrips, 1)) * 1000) / 10}% dari trip</em>
          </div>
          <div>
            <span><Flag size={13} aria-hidden="true" /> Terbaik</span>
            <strong>{trendLoading ? '—' : `${best.ontime}%`}</strong>
            <em className="is-positive">{best.label.replace(/^(Sen|Sel|Rab|Kam|Jum|Sab|Min), /, '')}</em>
          </div>
        </div>

        <div className="fleetora-trend-legend" aria-hidden="true">
          <span><i className="is-ontime" /> Ontime (%)</span>
          <span><i className="is-delay" /> Delay (trip) — batang bawah</span>
          <span><i className="is-target" /> Target 90%</span>
        </div>

        <div ref={wrapRef} className="fleetora-trend-chart" role="img" aria-label={`Grafik tren leadtime: rata-rata ontime ${avgOntime} persen selama ${data.length} titik data. Titik tertinggi ${best.ontime} persen pada ${best.label}.`}>
          {trendLoading ? (
            <div className="fleetora-skeleton fleetora-eco-chart-skeleton" aria-hidden="true" />
          ) : (
            <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="fleetora-trend-svg"
            preserveAspectRatio="none"
            onMouseMove={handleMove}
            onMouseLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id="fleetora-ontime-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--success)" stopOpacity="0.32" />
                <stop offset="100%" stopColor="var(--success)" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {geo.ticks.map((t) => (
              <g key={t.v}>
                <line x1={PAD.left} x2={W - PAD.right} y1={t.y} y2={t.y} className="fleetora-chart-grid" />
                <text x={PAD.left - 10} y={t.y + 4} textAnchor="end" className="fleetora-chart-axis">{t.v}%</text>
              </g>
            ))}

            {geo.bars.map((b, i) => (
              <motion.g
                key={`bar-${i}`}
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: hover === null || hover === i ? 1 : 0.35 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, delay: prefersReducedMotion ? 0 : Math.min(i, 24) * 0.015 }}
              >
                <rect
                  x={b.x - 9}
                  y={b.y}
                  width="18"
                  height={Math.max(b.h, 3)}
                  rx="5"
                  className={hover === i ? 'fleetora-chart-bar is-active' : 'fleetora-chart-bar'}
                />
              </motion.g>
            ))}

            <motion.path
              key={`area-${range}`}
              d={geo.area}
              fill="url(#fleetora-ontime-area)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.5, delay: prefersReducedMotion ? 0 : 0.15 }}
            />
            <motion.path
              key={`line-${range}`}
              d={geo.line}
              className="fleetora-chart-line"
              initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.7, ease: 'easeOut' }}
            />

            <line x1={PAD.left} x2={W - PAD.right} y1={geo.targetY} y2={geo.targetY} className="fleetora-chart-target" />
            <text x={W - PAD.right} y={geo.targetY - 7} textAnchor="end" className="fleetora-chart-target-label">Target 90%</text>

            {hoverPoint && (
              <line x1={hoverPoint.x} x2={hoverPoint.x} y1={PAD.top} y2={PAD.top + geo.innerH} className="fleetora-chart-crosshair" />
            )}

            {geo.points.map((p, i) => (
              <circle
                key={`pt-${i}`}
                cx={p.x}
                cy={p.y}
                r={hover === i ? 6 : 4}
                className={hover === i ? 'fleetora-chart-point is-active' : 'fleetora-chart-point'}
              />
            ))}

            {data.map((d, i) => (
              <text
                key={`lx-${i}`}
                x={geo.points[i].x}
                y={H - 10}
                textAnchor="middle"
                className="fleetora-chart-axis"
              >
                {d.label.includes(',') ? d.label.split(',')[1].trim() : d.label}
              </text>
            ))}
          </svg>

          {active && hoverPoint && (
            <div
              className="fleetora-chart-tooltip"
              style={{
                left: `${(hoverPoint.x / W) * 100}%`,
                top: `${(hoverPoint.y / H) * 100}%`,
                transform: hover !== null && hover >= data.length - 2 ? 'translate(-110%, -115%)' : 'translate(10%, -115%)',
              }}
              role="status"
            >
              <b>{active.label}</b>
              <span>Ontime <strong>{active.ontime}%</strong></span>
              <span>Delay <strong>{active.delay} trip</strong></span>
              <span>Total <strong>{active.trips} trip</strong></span>
            </div>
          )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

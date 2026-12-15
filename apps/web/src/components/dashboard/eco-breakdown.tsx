import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { useEcoBreakdown } from './hooks'

const R = 76
const CIRC = 2 * Math.PI * R
const GAP = 4

export function EcoBreakdownCard({ onOpen }: { onOpen: () => void }) {
  const prefersReducedMotion = useReducedMotion()
  const [active, setActive] = React.useState<number | null>(null)
  const { categories, total, live, loading } = useEcoBreakdown()

  let acc = 0
  const segments = categories.map((c) => {
    const frac = c.count / total
    const len = frac * CIRC
    const seg = { ...c, frac, len, offset: acc }
    acc += len
    return seg
  })

  const activeSeg = active !== null ? segments[active] : null

  return (
    <Card className="fleetora-eco-card overflow-hidden">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-[15px]">Eco Breakdown</CardTitle>
          </div>
          <CardDescription className="mt-1.5">
            {live
              ? `Kategori pelanggaran eco driving · ${total} event · 30 hari terakhir`
              : `Kategori pelanggaran eco driving · ${total} event hari ini`}
          </CardDescription>
        </div>
        <button
          type="button"
          className="fleetora-panel-more shrink-0"
          aria-label="Buka detail eco driving"
          onClick={onOpen}
        >
          <ArrowUpRight size={15} />
        </button>
      </CardHeader>

      <CardContent className="px-5 pb-4">
        {loading ? (
          <div aria-hidden="true">
            <div className="fleetora-skeleton fleetora-donut-skeleton" />
            <div className="fleetora-skeleton fleetora-skeleton-line" style={{ margin: '0 8px 10px' }} />
            <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ margin: '0 8px 10px' }} />
            <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: '64%', margin: '0 8px' }} />
          </div>
        ) : (
          <>
        <div className="fleetora-eco-donut-wrap">
          <svg viewBox="0 0 200 200" className="fleetora-eco-donut" role="img" aria-label={`Donut kategori eco driving: ${segments.map((s) => `${s.label} ${s.count} event`).join(', ')}. Data estimasi smartphone.`}>
            <circle cx="100" cy="100" r={R} className="fleetora-donut-track" />
            <g transform="rotate(-90 100 100)">
              {segments.map((s, i) => (
                <motion.circle
                  key={s.key}
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  stroke={s.colorVar}
                  strokeWidth={active === i ? 30 : 24}
                  strokeDasharray={`${Math.max(s.len - GAP, 2)} ${CIRC - Math.max(s.len - GAP, 2)}`}
                  strokeDashoffset={-s.offset}
                  strokeLinecap="butt"
                  className="fleetora-donut-seg"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: active === null || active === i ? 1 : 0.35 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, delay: prefersReducedMotion ? 0 : i * 0.06 }}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                />
              ))}
            </g>
          </svg>
          <div className="fleetora-donut-center" aria-hidden="true">
            <strong>{activeSeg ? activeSeg.count : total}</strong>
            <span>{activeSeg ? 'event' : 'total event'}</span>
            <small>{activeSeg ? `${Math.round(activeSeg.frac * 1000) / 10}% dari total` : live ? '30 hari terakhir' : '8,2 per 100 km'}</small>
          </div>
        </div>

        <ul className="fleetora-eco-legend" aria-label="Rincian kategori pelanggaran">
          {segments.map((s, i) => (
            <li key={s.key}>
              <button
                type="button"
                className={active === i ? 'fleetora-eco-legend-row is-active' : 'fleetora-eco-legend-row'}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={onOpen}
                aria-label={`${s.label}: ${s.count} event, ${Math.round(s.frac * 1000) / 10} persen. ${s.note}`}
              >
                <span className="fleetora-eco-legend-dot" style={{ background: s.colorVar }} aria-hidden="true" />
                <span className="fleetora-eco-legend-label">
                  <b>{s.label}</b>
                  <small>{s.note}</small>
                </span>
                <span className="fleetora-eco-legend-value">
                  <b>{s.count}</b>
                  <small>{Math.round(s.frac * 1000) / 10}%</small>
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
        )}
      </CardContent>

      <Separator />
      <CardFooter className="justify-between gap-3 px-5 pb-4 pt-3">
        <div className="fleetora-eco-score">
          {live ? (
            <>
              <span>Total 30 hari terakhir</span>
              <strong>{total}</strong>
            </>
          ) : (
            <>
              <span>Skor eco rata-rata</span>
              <strong>84<span>/100</span></strong>
            </>
          )}
        </div>
        <button type="button" className="fleetora-eco-detail-link" onClick={onOpen}>
          Lihat detail <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </CardFooter>
    </Card>
  )
}

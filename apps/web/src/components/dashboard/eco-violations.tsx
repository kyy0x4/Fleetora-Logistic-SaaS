import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowUpRight, ChevronRight, CornerUpRight, Gauge, Hand, Leaf, OctagonAlert, Search, Zap,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ecoBreakdownData, ecoViolationsData, type EcoCategoryKey, type EcoSeverity } from './data'
import { useEcoViolations } from './hooks'

const CATEGORY_ICONS: Record<EcoCategoryKey, React.ElementType> = {
  pengereman: Hand,
  overspeed: Gauge,
  akselerasi: Zap,
  tikungan: CornerUpRight,
}

const SEVERITY_BADGE: Record<EcoSeverity, 'danger' | 'warning' | 'info'> = {
  KRITIS: 'danger',
  PERINGATAN: 'warning',
  RINGAN: 'info',
}

type Filter = 'semua' | 'KRITIS' | 'PERINGATAN' | 'RINGAN'

export function EcoViolationsCard({ onOpen }: { onOpen: () => void }) {
  const prefersReducedMotion = useReducedMotion()
  const [filter, setFilter] = React.useState<Filter>('semua')
  const [query, setQuery] = React.useState('')
  const { rows, live, total30d, loading } = useEcoViolations(filter)
  const term = query.trim().toLowerCase()
  const filteredRows = term
    ? rows.filter((v) => `${v.driver} ${v.plate} ${v.typeLabel} ${v.location} ${v.detail} ${v.id}`.toLowerCase().includes(term))
    : rows
  const kritis = ecoViolationsData.filter((v) => v.severity === 'KRITIS').length

  const colorOf = (key: EcoCategoryKey) => ecoBreakdownData.find((c) => c.key === key)?.colorVar ?? 'var(--accent)'

  return (
    <Card className="fleetora-violations-card overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-[15px]">Eco Violations</CardTitle>
            {!live && (
              <Badge variant="danger">
                <OctagonAlert size={10} aria-hidden="true" />
                {kritis} kritis hari ini
              </Badge>
            )}
          </div>
          <CardDescription className="mt-1.5">
            Pelanggaran terbaru dari sensor smartphone · klik baris untuk membuka riwayat eco driving
          </CardDescription>
        </div>
        <div className="flex flex-col items-end gap-2">
        <label className="fleetora-search-field">
          <Search size={13} aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari driver, plat, lokasi…"
            aria-label="Cari pelanggaran eco driving"
          />
        </label>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList aria-label="Filter tingkat keparahan pelanggaran" className="max-w-full overflow-x-auto fleetora-tabs-scroll">
            <TabsTrigger value="semua">Semua</TabsTrigger>
            <TabsTrigger value="KRITIS">Kritis</TabsTrigger>
            <TabsTrigger value="PERINGATAN">Peringatan</TabsTrigger>
            <TabsTrigger value="RINGAN">Ringan</TabsTrigger>
          </TabsList>
        </Tabs>
        </div>
      </CardHeader>

      <CardContent className="px-2 pb-2 sm:px-3">
        <div className="fleetora-violations-head" aria-hidden="true">
          <span className="fleetora-violations-head-label">Pelanggaran</span>
          <span className="is-detail">Rincian nilai</span>
          <span>Waktu</span>
          <span>Tingkat</span>
          <span>Skor</span>
          <span />
        </div>

        <ul className="fleetora-violations-list" aria-label="Daftar pelanggaran eco driving terbaru">
          {loading ? (
            <>
              {Array.from({ length: 3 }).map((_, i) => (
                <li key={i} style={{ padding: '12px 14px' }} aria-hidden="true">
                  <div className="fleetora-skeleton fleetora-skeleton-line" style={{ width: `${82 - i * 14}%` }} />
                  <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 8 }} />
                </li>
              ))}
            </>
          ) : filteredRows.map((v, i) => {
            const Icon = CATEGORY_ICONS[v.category]
            return (
              <motion.li
                key={v.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, delay: prefersReducedMotion ? 0 : i * 0.04 }}
              >
                <button
                  type="button"
                  className="fleetora-violation-row"
                  onClick={onOpen}
                  aria-label={`${v.typeLabel} oleh ${v.driver}, armada ${v.plate}, ${v.severity.toLowerCase()}, skor ${v.scoreDelta}. Buka riwayat eco driving.`}
                >
                  <span className="fleetora-violation-icon" style={{ color: colorOf(v.category) }} aria-hidden="true">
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
          {!loading && filteredRows.length === 0 && (
            <li className="fleetora-violations-empty">
              <Leaf size={18} aria-hidden="true" />
              <b>{term ? 'Tidak ada yang cocok dengan pencarian.' : `Tidak ada pelanggaran ${filter.toLowerCase()} pada daftar demo ini.`}</b>
              <small>{term ? 'Coba kata kunci lain.' : 'Coba filter lain atau buka riwayat lengkap Eco Driving.'}</small>
            </li>
          )}
        </ul>
      </CardContent>

      <Separator />
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <p className="fleetora-violations-foot-note">
          {live
            ? <>Menampilkan <b>{filteredRows.length}</b> pelanggaran · {total30d} event · 30 hari terakhir · WIB</>
            : <>Menampilkan <b>{filteredRows.length}</b> dari 128 event · periode 09 Des 2026 · WIB</>}
        </p>
        <button type="button" className="fleetora-eco-detail-link" onClick={onOpen}>
          Buka riwayat Eco Driving <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
    </Card>
  )
}

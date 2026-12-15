import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check, Clock3, OctagonAlert, Search, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import { DriverAvatar } from '@/components/ui/driver-avatar'
import { Reveal } from '@/components/ui/reveal'
import { SelectMenu } from '@/components/ui/select-menu'
import type { AlertLogTone } from '@/components/ui/alert-log'
import type { JournalTripRow, JournalVehicleRow } from './data'
import { useJournalOptions, useJournalTrips, useJournalVehicles, type JournalFilters } from './hooks'

type NotifyFn = (title: string, detail: string, tone?: AlertLogTone) => void

type VehicleSelection = { key: string; nopol: string; driverId: string | null; driverName: string }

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
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })
}

function formatDev(dev: number | null | undefined): string {
  if (dev === null || dev === undefined) return '—'
  const rounded = Math.round(dev)
  return `${rounded > 0 ? '+' : ''}${rounded.toLocaleString('id-ID')} mnt`
}

function statusVariant(status: string): 'success' | 'danger' | 'warning' | 'info' | 'neutral' {
  if (status === 'SELESAI') return 'success'
  if (status === 'LOADING' || status === 'MENUNGGU') return 'warning'
  if (status === 'BERANGKAT' || status === 'DI_TUJUAN') return 'info'
  return 'neutral'
}

type JournalStep = {
  label: string
  time: string | null
  dev?: number | null
  note?: string
  isPlan?: boolean
}

function buildSteps(row: JournalTripRow): JournalStep[] {
  return [
    { label: 'Plan Outpool (DCCP)', time: row.plan_dccp, isPlan: true },
    { label: 'Aktual Outpool', time: row.actual_outpool, dev: row.dev_outpool },
    { label: 'In PDC', time: row.actual_in_pdc },
    {
      label: 'Out PDC · selesai loading',
      time: row.actual_out_pdc,
      note: row.loading_minutes !== null && row.loading_minutes !== undefined ? `Dwell loading ${row.loading_minutes.toLocaleString('id-ID')} mnt` : undefined,
    },
    { label: 'Plan Unloading (bongkar)', time: row.plan_unloading, isPlan: true },
    { label: 'Aktual Unloading', time: row.actual_unloading, dev: row.dev_unloading },
  ]
}

function vehicleKeyOf(v: JournalVehicleRow): string {
  return `${v.nopol}|${v.driver}`
}

type JournalPresetKey = 'hari-ini' | 'kemarin' | '3-hari' | '7-hari' | 'bulan-lalu'

function journalPresetRange(key: JournalPresetKey): { start: string; end: string } {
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

const JOURNAL_DATE_PRESETS: { key: JournalPresetKey; label: string }[] = [
  { key: 'hari-ini', label: 'Hari ini' },
  { key: 'kemarin', label: 'Kemarin' },
  { key: '3-hari', label: '3 hari lalu' },
  { key: '7-hari', label: '7 hari lalu' },
  { key: 'bulan-lalu', label: 'Bulan lalu' },
]

export function JournalTripPage({ onNotify }: { onNavigate?: (name: string) => void; onNotify?: NotifyFn }) {
  const prefersReducedMotion = useReducedMotion()
  const [dateFrom, setDateFrom] = React.useState(() => toIsoLocal(addDaysLocal(todayLocal(), -29)))
  const [dateTo, setDateTo] = React.useState(() => toIsoLocal(todayLocal()))
  const [shift, setShift] = React.useState('semua')
  const [area, setArea] = React.useState('semua')
  const [ritase, setRitase] = React.useState('semua')
  const [vehicle, setVehicle] = React.useState<VehicleSelection | null>(null)
  const [listSearch, setListSearch] = React.useState('')
  const [selectedTripId, setSelectedTripId] = React.useState<string | null>(null)

  const start = dateFrom <= dateTo ? dateFrom : dateTo
  const end = dateFrom <= dateTo ? dateTo : dateFrom

  const baseFilters: JournalFilters = React.useMemo(
    () => ({ start, end, shift, area, ritase }),
    [start, end, shift, area, ritase],
  )
  const tripFilters: JournalFilters = React.useMemo(
    () => ({
      ...baseFilters,
      armada: vehicle?.nopol,
      driver: vehicle?.driverId ?? undefined,
      driverName: vehicle?.driverName,
    }),
    [baseFilters, vehicle],
  )

  const { rows: vehicles, loading: vehiclesLoading } = useJournalVehicles(baseFilters)
  const { rows, total, live, loading } = useJournalTrips(tripFilters)
  const options = useJournalOptions()

  const selected = React.useMemo(
    () => rows.find((r) => r.id === selectedTripId) ?? rows[0] ?? null,
    [rows, selectedTripId],
  )

  const rangeLabel = `${formatDayShort(start)} – ${formatDayShort(end)}`
  const hasActiveFilters = shift !== 'semua' || area !== 'semua' || ritase !== 'semua' || vehicle !== null
  const finishedCount = rows.filter((r) => r.status === 'SELESAI').length
  const devUnloadingValues = rows.map((r) => r.dev_unloading).filter((v): v is number => v !== null)
  const avgDevUnloading = devUnloadingValues.length
    ? Math.round((devUnloadingValues.reduce((s, v) => s + v, 0) / devUnloadingValues.length) * 10) / 10
    : null
  const totalTrips = vehicles[0]?.total_trips ?? total
  const searchTerm = listSearch.trim().toLowerCase()
  const filteredVehicles = searchTerm
    ? vehicles.filter((v) => `${v.nopol} ${v.driver}`.toLowerCase().includes(searchTerm))
    : vehicles
  const filteredTrips = searchTerm
    ? rows.filter((r) => `${r.nopol} ${r.driver} ${r.ritase} ${r.pdc_muat} ${r.pdc_bongkar} ${r.shift} ${r.area}`.toLowerCase().includes(searchTerm))
    : rows
  const listKey = `${start}|${end}|${shift}|${area}|${ritase}|${vehicle?.key ?? 'all'}`

  const resetFilters = React.useCallback(() => {
    setListSearch('')
    setShift('semua')
    setArea('semua')
    setRitase('semua')
    setVehicle(null)
    setDateFrom(toIsoLocal(addDaysLocal(todayLocal(), -29)))
    setDateTo(toIsoLocal(todayLocal()))
  }, [])

  const activePreset = ((): JournalPresetKey | null => {
    for (const preset of JOURNAL_DATE_PRESETS) {
      const r = journalPresetRange(preset.key)
      if (r.start === start && r.end === end) return preset.key
    }
    return null
  })()

  const applyPreset = (key: JournalPresetKey) => {
    const r = journalPresetRange(key)
    setDateFrom(r.start)
    setDateTo(r.end)
  }

  const pickVehicle = (v: JournalVehicleRow) => {
    const key = vehicleKeyOf(v)
    setVehicle((prev) => (prev?.key === key ? null : { key, nopol: v.nopol, driverId: v.driver_id, driverName: v.driver }))
    setSelectedTripId(null)
  }

  const listItemMotion = (index: number) => ({
    initial: prefersReducedMotion ? false : ({ opacity: 0, y: 6 } as const),
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: prefersReducedMotion ? 0.01 : 0.25,
      delay: prefersReducedMotion ? 0 : Math.min(index, 12) * 0.03,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  })

  return (
    <div className="fleetora-eco-page">
      <div className="fleetora-module-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Journal Trip</h1>
          <p className="fleetora-muted mt-1 text-[11px]">
            Pilih armada/driver lalu ritase-nya untuk melihat jurnal checkpoint · {rangeLabel}
          </p>
        </div>
      </div>

      {!loading && !vehiclesLoading && !live && (
        <div className="fleetora-status-alert fleetora-eco-offline-banner" role="alert">
          <OctagonAlert size={16} aria-hidden="true" />
          <span>
            <b>Database belum terhubung</b> — menampilkan data demo. Atur <code>VITE_SUPABASE_URL</code> &amp;{' '}
            <code>VITE_SUPABASE_ANON_KEY</code>, lalu refresh halaman ini.
          </span>
        </div>
      )}

      <section className="fleetora-eco-filterbar" aria-label="Filter journal trip">
        <div className="flex flex-wrap items-center gap-2">
          <span className="fleetora-soft text-[11px]">Dari</span>
          <DatePicker value={dateFrom} onChange={setDateFrom} ariaLabel="Tanggal mulai journal" />
          <span className="fleetora-soft text-[11px]">Sampai</span>
          <DatePicker value={dateTo} onChange={setDateTo} ariaLabel="Tanggal akhir journal" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter cepat tanggal">
          {JOURNAL_DATE_PRESETS.map((preset) => (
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
          ariaLabel="Filter shift"
          value={shift}
          onChange={setShift}
          options={[{ value: 'semua', label: 'Semua shift' }, ...options.shifts]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter area"
          value={area}
          onChange={setArea}
          options={[{ value: 'semua', label: 'Semua area' }, ...options.areas]}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Filter ritase"
          value={ritase}
          onChange={setRitase}
          options={[{ value: 'semua', label: 'Semua ritase' }, ...options.ritases]}
          size="sm"
        />
        <label className="fleetora-search-field">
          <Search size={13} aria-hidden="true" />
          <input
            value={listSearch}
            onChange={(e) => setListSearch(e.target.value)}
            placeholder="Cari plat / driver / ritase…"
            aria-label="Cari armada atau ritase"
          />
        </label>
        {vehicle && (
          <span className="fleetora-actchip">
            <span>{vehicle.nopol} · {vehicle.driverName}</span>
            <button type="button" aria-label="Lihat semua armada" onClick={() => setVehicle(null)}>
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        )}
        {(hasActiveFilters || start !== toIsoLocal(addDaysLocal(todayLocal(), -29))) && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>Reset filter</Button>
        )}
      </section>

      <Reveal index={1}>
        <div className="grid gap-3 sm:grid-cols-4" aria-label="Ringkasan journal trip">
          {[
            { label: 'Total trip terfilter', value: totalTrips.toLocaleString('id-ID') },
            { label: 'Armada / driver', value: vehicles.length.toLocaleString('id-ID') },
            { label: vehicle ? 'Ritase armada ini' : 'Trip termuat (semua)', value: rows.length.toLocaleString('id-ID') },
            { label: 'Selesai pada daftar ini', value: `${finishedCount.toLocaleString('id-ID')} · dev unloading ${formatDev(avgDevUnloading)}` },
          ].map((stat) => (
            <article className="fleetora-kpi-box" key={stat.label}>
              <span className="fleetora-muted text-[11px]">{stat.label}</span>
              <b className="fleetora-kpi-number mt-2 block text-2xl tabular-nums">{stat.value}</b>
            </article>
          ))}
        </div>
      </Reveal>

      <div className="grid items-stretch gap-4 xl:grid-cols-[300px_340px_minmax(0,1fr)]">
        <Reveal index={2} style={{ height: '100%' }}>
          <Card className="fleetora-eco-card flex h-full flex-col overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
              <div className="min-w-0">
                <CardTitle className="text-[15px]">Armada / Driver</CardTitle>
                <CardDescription className="mt-1.5">Klik untuk melihat ritase-nya</CardDescription>
              </div>
              <Badge variant="neutral">{filteredVehicles.length.toLocaleString('id-ID')} unit</Badge>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col px-2 pb-3">
              <div className="fleetora-journal-scroll" role="listbox" aria-label="Daftar armada dan driver" key={`vehicles-${listKey}`}>
                {vehiclesLoading && vehicles.length === 0 ? (
                  <div aria-hidden="true" style={{ padding: '12px 16px' }}>
                    <div className="fleetora-skeleton fleetora-skeleton-line" />
                    <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 8 }} />
                  </div>
                ) : filteredVehicles.length === 0 ? (
                  <p className="fleetora-violations-empty">
                    <b>{searchTerm && vehicles.length > 0 ? 'Tidak ada yang cocok.' : 'Tidak ada armada.'}</b>
                    <small>{searchTerm && vehicles.length > 0 ? 'Coba kata kunci pencarian lain.' : 'Coba rentang tanggal atau filter lain.'}</small>
                  </p>
                ) : (
                  filteredVehicles.map((v, i) => {
                    const key = vehicleKeyOf(v)
                    const isActive = vehicle?.key === key
                    return (
                      <motion.button
                        key={key}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className="fleetora-eco-rank-row"
                        style={{
                          width: '100%', textAlign: 'left', background: isActive ? 'var(--surface-raised)' : 'transparent',
                          border: 0, font: 'inherit', color: 'inherit', cursor: 'pointer',
                        }}
                        onClick={() => pickVehicle(v)}
                        {...listItemMotion(i)}
                      >
                        <DriverAvatar url={v.avatar_url} name={v.driver || v.nopol} size={34} />
                        <span className="fleetora-eco-rank-main">
                          <b>{v.nopol}</b>
                          <small>{v.driver || '—'}</small>
                          <small>{formatDayShort(v.last_tanggal)} · {v.trip_count.toLocaleString('id-ID')} trip</small>
                        </span>
                        <Badge variant={statusVariant(v.last_status)}>{v.last_status.replaceAll('_', ' ')}</Badge>
                      </motion.button>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </Reveal>

        <Reveal index={3} style={{ height: '100%' }}>
          <Card className="fleetora-eco-card flex h-full flex-col overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
              <div className="min-w-0">
                <CardTitle className="text-[15px]">
                  {vehicle ? `Ritase — ${vehicle.nopol}` : 'Semua Trip'}
                </CardTitle>
                <CardDescription className="mt-1.5">
                  {vehicle ? `${vehicle.driverName} · klik ritase untuk jurnalnya` : 'Trip terbaru semua armada · klik untuk detail'}
                </CardDescription>
              </div>
              <Badge variant="neutral">{filteredTrips.length.toLocaleString('id-ID')} trip</Badge>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col px-2 pb-3">
              <div className="fleetora-journal-scroll" role="listbox" aria-label="Daftar ritase trip" key={`trips-${listKey}`}>
                {loading && rows.length === 0 ? (
                  <div aria-hidden="true" style={{ padding: '12px 16px' }}>
                    <div className="fleetora-skeleton fleetora-skeleton-line" />
                    <div className="fleetora-skeleton fleetora-skeleton-line is-short" style={{ marginTop: 8 }} />
                  </div>
                ) : filteredTrips.length === 0 ? (
                  <p className="fleetora-violations-empty">
                    <b>{searchTerm && rows.length > 0 ? 'Tidak ada yang cocok.' : 'Tidak ada ritase.'}</b>
                    <small>{searchTerm && rows.length > 0 ? 'Coba kata kunci pencarian lain.' : 'Armada ini tidak punya ritase pada filter tersebut.'}</small>
                  </p>
                ) : (
                  filteredTrips.map((row, i) => {
                    const isSelected = selected?.id === row.id
                    return (
                      <motion.button
                        key={row.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className="fleetora-eco-rank-row"
                        style={{
                          width: '100%', textAlign: 'left', background: isSelected ? 'var(--surface-raised)' : 'transparent',
                          border: 0, font: 'inherit', color: 'inherit', cursor: 'pointer',
                        }}
                        onClick={() => {
                          setSelectedTripId(row.id)
                          onNotify?.(row.id, `${row.nopol} · ${row.driver || '—'} · ${row.status}`, row.status === 'SELESAI' ? 'success' : 'info')
                        }}
                        {...listItemMotion(i)}
                      >
                        <DriverAvatar url={row.driver_avatar} name={row.driver || row.nopol} size={34} />
                        <span className="fleetora-eco-rank-main">
                          <b>{row.ritase || row.nopol || '—'}</b>
                          <small>{formatDayShort(row.tanggal)} · {row.nopol}{vehicle ? '' : ` · ${row.driver || '—'}`}</small>
                          <small>{[row.shift, row.area, `${row.pdc_muat || '—'} → ${row.pdc_bongkar || '—'}`].filter(Boolean).join(' · ')}</small>
                        </span>
                        <Badge variant={statusVariant(row.status)}>{row.status.replaceAll('_', ' ')}</Badge>
                      </motion.button>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </Reveal>

        <Reveal index={4} style={{ height: '100%' }}>
          {selected ? (
            <Card className="fleetora-eco-card flex h-full flex-col overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-3">
                <div className="flex min-w-0 items-start gap-3">
                  <DriverAvatar url={selected.driver_avatar} name={selected.driver || selected.nopol} size={38} />
                  <div className="min-w-0">
                  <CardTitle className="text-[15px]">Journal — {selected.nopol || selected.id}</CardTitle>
                  <CardDescription className="mt-1.5">
                    {formatDayShort(selected.tanggal)} · {selected.pdc_muat || '—'} → {selected.pdc_bongkar || '—'} · {selected.ritase || '—'} · semua waktu WIB
                  </CardDescription>
                  </div>
                </div>
                <Badge variant={statusVariant(selected.status)}>{selected.status.replaceAll('_', ' ')}</Badge>
              </CardHeader>
              <CardContent className="flex-1 px-5 pb-5">
                <motion.div
                  key={selected.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="grid gap-x-6 gap-y-0 sm:grid-cols-2">
                    {buildSteps(selected).map((step, i) => {
                      const done = Boolean(step.time)
                      return (
                        <motion.div
                          key={`${selected.id}-${i}`}
                          className="relative grid grid-cols-[28px_1fr_auto] items-start gap-3 pb-5"
                          initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0.01 : 0.3, delay: prefersReducedMotion ? 0 : i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <div className="relative flex justify-center">
                            <span className={`fleetora-journal-dot ${done && !step.isPlan ? 'is-done' : 'is-upcoming'}`}>
                              {done && !step.isPlan ? <Check size={13} /> : <Clock3 size={13} />}
                            </span>
                            {i < 4 && <span className="fleetora-journal-line" />}
                          </div>
                          <div>
                            <b className="text-[11px]">{step.label}</b>
                            {step.note && <p className="fleetora-muted mt-1 text-[10px]">{step.note}</p>}
                            {step.isPlan && <p className="fleetora-muted mt-1 text-[10px]">Target jadwal</p>}
                          </div>
                          <div className="text-right">
                            <b className="text-[12px] tabular-nums">{step.time ? step.time.slice(0, 5) : '—'}</b>
                            {step.dev !== undefined && (
                              <div className="mt-1">
                                <Badge variant={step.dev === null ? 'neutral' : step.dev > 15 ? 'danger' : 'success'}>
                                  {formatDev(step.dev)}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-3 xl:grid-cols-4">
                    {[
                      ['Driver', selected.driver || '—'],
                      ['Armada', selected.nopol || '—'],
                      ['Area', selected.area || '—'],
                      ['Shift', selected.shift || '—'],
                      ['Ritase', selected.ritase || '—'],
                      ['PDC Muat', selected.pdc_muat || '—'],
                      ['PDC Bongkar', selected.pdc_bongkar || '—'],
                      ['Deviasi Outpool', formatDev(selected.dev_outpool)],
                      ['Durasi Loading', selected.loading_minutes !== null && selected.loading_minutes !== undefined ? `${selected.loading_minutes.toLocaleString('id-ID')} mnt` : '—'],
                      ['Deviasi Unloading', formatDev(selected.dev_unloading)],
                    ].map(([label, value]) => (
                      <div className="fleetora-subcard" key={label}>
                        <span className="fleetora-muted block text-[10px]">{label}</span>
                        <b className="mt-1 block text-[11px]">{value}</b>
                      </div>
                    ))}
                  </div>
                  <p className="fleetora-muted mt-4 text-[11px] leading-5">
                    <b className="fleetora-text-strong">Catatan jurnal: </b>
                    {selected.dev_unloading !== null && selected.dev_unloading !== undefined && selected.dev_unloading > 15
                      ? `Unloading terlambat ${selected.dev_unloading.toLocaleString('id-ID')} menit dari plan. Telusuri penyebabnya di halaman Leadtime (Reason Delay).`
                      : selected.dev_outpool !== null && selected.dev_outpool !== undefined && selected.dev_outpool > 15
                        ? `Keberangkatan outpool terlambat ${selected.dev_outpool.toLocaleString('id-ID')} menit dari Plan DCCP.`
                        : 'Tidak ada deviasi melebihi toleransi 15 menit pada checkpoint yang tercatat.'}
                  </p>
                </motion.div>
              </CardContent>
            </Card>
          ) : (
            <Card className="fleetora-eco-card flex h-full flex-col overflow-hidden">
              <CardContent className="flex flex-1 items-center justify-center py-10">
                <div className="fleetora-violations-empty">
                  <b>Belum ada trip terpilih.</b>
                  <small>Pilih armada/driver lalu ritase-nya di kolom sebelumnya.</small>
                </div>
              </CardContent>
            </Card>
          )}
        </Reveal>
      </div>
    </div>
  )
}

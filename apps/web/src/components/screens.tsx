import React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  CalendarDays, Check, CheckCircle2, Download, MapPin, PanelLeftClose,
  PanelLeftOpen, Plus, Search, SlidersHorizontal, Truck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SelectMenu, type SelectOption } from '@/components/ui/select-menu'
import type { AlertLogTone } from '@/components/ui/alert-log'
import type { FleetVehicle } from '@/components/fleet-map'
import { Reveal } from '@/components/ui/reveal'
import { EcoDrivingPage } from '@/components/dashboard/eco-driving-page'
import { PlanningPage } from '@/components/dashboard/planning-page'

const FleetMap = React.lazy(() => import('@/components/fleet-map').then(({ FleetMap: Map }) => ({ default: Map })))

type NotifyFn = (title: string, detail: string, tone?: AlertLogTone, target?: string) => void
type Props = { name: string; onNavigate: (name: string) => void; onNotify?: NotifyFn }

const trips = [
  { id: 'TRP-2401', customer: 'Toko Melati', route: 'Gudang A — Toko Melati', vehicle: 'B 9123 UT', driver: 'Budi Santoso', status: 'BERANGKAT', target: '09:42 WIB', delay: 'Ontime' },
  { id: 'TRP-2402', customer: 'PT Samudra Logistik', route: 'Gudang A — Pelabuhan', vehicle: 'B 4451 TX', driver: 'Rudi Hartono', status: 'DITAHAN', target: 'Ditahan', delay: 'Tenko' },
  { id: 'TRP-2403', customer: 'Pabrik Cikarang', route: 'Pabrik Cikarang — Toko B', vehicle: 'B 7822 KJ', driver: 'Agus Prasetyo', status: 'DI_TUJUAN', target: '10:05 WIB', delay: '+3 menit' },
  { id: 'TRP-2404', customer: 'PT Sumber Rezeki', route: 'Gudang Timur — Depo Utama', vehicle: 'B 2109 RF', driver: 'Andi Wijaya', status: 'SELESAI', target: '10:25 WIB', delay: 'Ontime' },
]

const fallbackArmada: FleetVehicle[] = [
  { plate: 'B 9123 UT', driver: 'Budi Santoso', group: 'Truk CDD', status: 'BERANGKAT', speed: 48, location: 'Jakarta Timur', position: [-6.2062, 106.9007] },
  { plate: 'B 4451 TX', driver: 'Rudi Hartono', group: 'Truk Fuso', status: 'DITAHAN', speed: 0, location: 'Gudang A', position: [-6.1366, 106.8798] },
  { plate: 'B 7822 KJ', driver: 'Agus Prasetyo', group: 'Truk Box', status: 'DI_TUJUAN', speed: 12, location: 'Toko Melati', position: [-6.333, 107.133] },
  { plate: 'B 2109 RF', driver: 'Andi Wijaya', group: 'Truk CDD', status: 'OFFLINE', speed: 0, location: 'Pool Utama', position: [-6.245, 106.85] },
]

const checkpoints = [
  { name: 'Pool Utama', type: 'Titik awal', target: '07:00', actual: '06:54', status: 'SELESAI', delta: '-6 menit' },
  { name: 'Gudang A', type: 'Muat', target: '07:45', actual: '07:51', status: 'SELESAI', delta: '+6 menit' },
  { name: 'Rest Area KM 57', type: 'Transit', target: '08:40', actual: '08:38', status: 'SELESAI', delta: '-2 menit' },
  { name: 'Toko Melati', type: 'Bongkar', target: '09:30', actual: '—', status: 'BERIKUTNYA', delta: 'Target 09:30' },
]

function PageHeader({
  title,
  description,
  action,
  onAction,
}: {
  title: string
  description: string
  action?: string
  onAction?: () => void
}) {
  const prefersReducedMotion = useReducedMotion()
  return (
    <motion.div
      className="fleetora-module-heading mb-5 flex flex-wrap items-end justify-between gap-3"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div>
        <h1>{title}</h1>
        <p className="fleetora-muted mt-1 text-[11px]">{description}</p>
      </div>
      {action && (
        <Button size="sm" onClick={onAction}>
          <Plus size={14} />
          {action}
        </Button>
      )}
    </motion.div>
  )
}

function Panel({
  title,
  detail,
  action,
  children,
  className = '',
  index = 2,
}: {
  title: string
  detail?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  index?: number
}) {
  const prefersReducedMotion = useReducedMotion()
  return (
    <motion.section
      className={`fleetora-panel fleetora-module-panel ${className}`}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0.01 : 0.35,
        delay: prefersReducedMotion ? 0 : Math.min(index, 8) * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="fleetora-panel-heading fleetora-module-panel-head">
        <div>
          <h2>{title}</h2>
          {detail && <p>{detail}</p>}
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  )
}

function DemoBanner() {
  const prefersReducedMotion = useReducedMotion()
  return (
    <motion.div
      className="demo-indicator mb-4 rounded-xl px-3.5 py-2 text-[11px]"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, delay: prefersReducedMotion ? 0 : 0.06, ease: [0.22, 1, 0.36, 1] }}
    >
      Data demo · Nilai simulasi, bukan data operasional real-time.
    </motion.div>
  )
}

function FilterBar({
  search = 'Cari data...',
  searchValue,
  onSearchChange,
  filters,
  onFilterToggle,
}: {
  search?: string
  searchValue: string
  onSearchChange: (value: string) => void
  filters: {
    key: string
    label: string
    value: string
    onChange: (value: string) => void
    options: (string | SelectOption)[]
  }[]
  onFilterToggle?: () => void
}) {
  return (
    <div className="fleetora-filter-bar">
      <label className="fleetora-filter-search">
        <Search size={14} />
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={search}
          aria-label={search}
        />
      </label>
      <Button variant="secondary" size="sm" className="fleetora-filter-date">
        <CalendarDays size={13} />
        09 Des 2026
      </Button>
      {filters.map((filter) => (
        <SelectMenu
          key={filter.key}
          ariaLabel={filter.label}
          value={filter.value}
          onChange={filter.onChange}
          options={filter.options}
          size="sm"
        />
      ))}
      <Button variant="secondary" size="icon" aria-label="Reset filter" onClick={onFilterToggle}>
        <SlidersHorizontal size={14} />
      </Button>
    </div>
  )
}

function exportCsv(filename: string, headers: string[], rows: string[][]) {
  const csv = [headers, ...rows]
    .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(','))
    .join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function TableView({ name, onNavigate, onNotify }: Props) {
  const isVehicle = name === 'Armada'
  const isDriver = name === 'Driver'
  const isTenko = name.includes('Tenko') || name === 'Riwayat Tenko'
  const isEco = name.includes('Eco')
  const isLeadtime = name.includes('Leadtime')

  const [query, setQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('Semua status')
  const [customerFilter, setCustomerFilter] = React.useState('Semua customer')

  React.useEffect(() => {
    setQuery('')
    setStatusFilter('Semua status')
    setCustomerFilter('Semua customer')
  }, [name])

  const title = isVehicle
    ? 'Daftar armada'
    : isDriver
      ? 'Daftar driver'
      : isTenko
        ? 'Riwayat pemeriksaan Tenko'
        : isEco
          ? 'Riwayat eco driving'
          : isLeadtime
            ? 'Performa leadtime per customer'
            : 'Daftar perjalanan'

  const allRows = isVehicle
    ? [
        ['B 9123 UT', 'Truk CDD', 'Budi Santoso', 'Aktif'],
        ['B 4451 TX', 'Truk Fuso', 'Rudi Hartono', 'Aktif'],
        ['B 7822 KJ', 'Truk Box', 'Agus Prasetyo', 'Aktif'],
        ['B 2109 RF', 'Truk CDD', 'Andi Wijaya', 'Offline'],
      ]
    : isDriver
      ? [
          ['Budi Santoso', 'DR-001', 'B 9123 UT', 'Aktif'],
          ['Rudi Hartono', 'DR-002', 'B 4451 TX', 'Aktif'],
          ['Agus Prasetyo', 'DR-003', 'B 7822 KJ', 'Aktif'],
          ['Andi Wijaya', 'DR-004', 'B 2109 RF', 'Aktif'],
        ]
      : isTenko
        ? [
            ['09:10 WIB', 'Budi Santoso', 'B 9123 UT', 'Normal'],
            ['08:52 WIB', 'Rudi Hartono', 'B 4451 TX', 'Abnormal'],
            ['08:30 WIB', 'Agus Prasetyo', 'B 7822 KJ', 'Perhatian'],
            ['08:15 WIB', 'Andi Wijaya', 'B 2109 RF', 'Normal'],
          ]
        : isEco
          ? [
              ['09:12 WIB', 'B 9123 UT', 'Budi Santoso', 'Pengereman mendadak'],
              ['08:55 WIB', 'B 7822 KJ', 'Agus Prasetyo', 'Overspeed'],
              ['08:42 WIB', 'B 4451 TX', 'Rudi Hartono', 'Akselerasi berlebih'],
            ]
          : isLeadtime
            ? [
                ['Toko Melati', '34', '88%', '3 jam 48 menit'],
                ['PT Samudra Logistik', '21', '76%', '4 jam 12 menit'],
                ['Pabrik Cikarang', '18', '92%', '2 jam 35 menit'],
              ]
            : trips.map((trip) => [trip.id, trip.route, trip.vehicle, trip.status])

  const headers = isVehicle
    ? ['Nomor polisi', 'Jenis armada', 'Driver aktif', 'Status']
    : isDriver
      ? ['Nama driver', 'ID driver', 'Armada', 'Status']
      : isTenko
        ? ['Waktu', 'Driver', 'Armada', 'Hasil']
        : isEco
          ? ['Waktu', 'Armada', 'Driver', 'Jenis event']
          : isLeadtime
            ? ['Customer', 'Total trip', 'Ontime', 'Leadtime aktual']
            : ['ID trip', 'Rute', 'Armada', 'Status']

  const statusOptions = [
    'Semua status',
    ...new Set(allRows.map((row) => row[3])),
  ]

  const customerOptions = [
    'Semua customer',
    ...new Set(trips.map((trip) => trip.customer)),
  ]

  const visibleRows = allRows.filter((row) => {
    const matchesQuery = row.join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'Semua status' || row[3] === statusFilter
    const matchesCustomer =
      customerFilter === 'Semua customer' ||
      row.join(' ').toLowerCase().includes(customerFilter.toLowerCase()) ||
      trips.some(
        (trip) =>
          trip.customer === customerFilter &&
          (row.includes(trip.id) || row.includes(trip.vehicle) || row.includes(trip.driver)),
      )
    return matchesQuery && matchesStatus && matchesCustomer
  })

  return (
    <>
      <PageHeader
        title={name}
        description="Cari, filter, dan tinjau data operasional."
        action={isVehicle || isDriver ? `Tambah ${isVehicle ? 'armada' : 'driver'}` : undefined}
        onAction={() =>
          onNotify?.(
            `Tambah ${isVehicle ? 'armada' : 'driver'}`,
            'Form input demo siap dihubungkan ke endpoint POST API.',
            'info',
          )
        }
      />
      <DemoBanner />
      <Panel
        index={2}
        title={title}
        detail="Menampilkan data contoh · Diperbarui 10 detik lalu"
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              exportCsv(`fleetora-${name.toLowerCase().replaceAll(' ', '-')}.csv`, headers, visibleRows)
              onNotify?.('Ekspor selesai', `${visibleRows.length} baris ${title.toLowerCase()} diunduh.`, 'success')
            }}
          >
            <Download size={13} />
            Ekspor
          </Button>
        }
      >
        <FilterBar
          search={
            isVehicle
              ? 'Cari plat nomor...'
              : isDriver
                ? 'Cari nama driver...'
                : 'Cari ID, rute, atau kendaraan...'
          }
          searchValue={query}
          onSearchChange={setQuery}
          filters={[
            {
              key: 'status',
              label: 'Filter status',
              value: statusFilter,
              onChange: setStatusFilter,
              options: statusOptions,
            },
            {
              key: 'customer',
              label: 'Filter customer',
              value: customerFilter,
              onChange: setCustomerFilter,
              options: customerOptions,
            },
          ]}
          onFilterToggle={() => {
            setQuery('')
            setStatusFilter('Semua status')
            setCustomerFilter('Semua customer')
            onNotify?.('Filter direset', `Menampilkan seluruh data ${title.toLowerCase()}.`, 'info')
          }}
        />
        <div className="overflow-x-auto">
          <table className="fleetora-module-table">
            <thead>
              <tr>
                {headers.map((header) => (
                  <th key={header}>{header}</th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, j) => (
                    <td key={j}>
                      {j === 0 ? (
                        <b>{cell}</b>
                      ) : j === 3 && ['Aktif', 'Normal', 'Ontime', 'SELESAI', 'DI_TUJUAN'].includes(cell) ? (
                        <Badge variant="success">{cell.replaceAll('_', ' ')}</Badge>
                      ) : j === 3 && ['Perhatian', 'BERANGKAT'].includes(cell) ? (
                        <Badge variant="warning">{cell}</Badge>
                      ) : j === 3 && ['Abnormal', 'DITAHAN'].includes(cell) ? (
                        <Badge variant="danger">{cell}</Badge>
                      ) : j === 3 && ['Offline'].includes(cell) ? (
                        <Badge variant="neutral">{cell}</Badge>
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className="fleetora-module-link"
                      onClick={() => onNavigate(isTenko ? 'Input Tenko' : 'Journal Trip')}
                    >
                      Detail →
                    </button>
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={headers.length + 1} className="fleetora-empty-state">
                    Tidak ada data yang cocok dengan filter saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="fleetora-table-footer">
          <span>
            Menampilkan {visibleRows.length} dari {allRows.length} data demo
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm">Sebelumnya</Button>
            <Button variant="secondary" size="sm">Berikutnya</Button>
          </div>
        </div>
      </Panel>
    </>
  )
}

function formatWibDateTime(date: Date) {
  const tanggal = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date)
  const waktu = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date).replaceAll('.', ':')
  return `${tanggal} · ${waktu} WIB`
}

function Liveview({ onNavigate, onNotify }: Props) {
  const prefersReducedMotion = useReducedMotion()
  const [sidebarOpen, setSidebarOpen] = React.useState(true)
  const [selectedPlate, setSelectedPlate] = React.useState<string | null>(fallbackArmada[0].plate)
  const [query, setQuery] = React.useState('')
  const [groupFilter, setGroupFilter] = React.useState('Semua grup')
  const [statusFilter, setStatusFilter] = React.useState('Semua status')
  const [tick, setTick] = React.useState(0)
  const [now, setNow] = React.useState(() => new Date())

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTick((prev) => prev + 1)
      setNow(new Date())
    }, 2000)
    return () => window.clearInterval(timer)
  }, [])

  const liveVehicles = React.useMemo<FleetVehicle[]>(() => {
    const formattedTime = formatWibDateTime(now)
    return fallbackArmada.map((vehicle, index) => {
      if (vehicle.status === 'OFFLINE' || vehicle.status === 'DITAHAN') {
        return { ...vehicle, updatedAt: formattedTime }
      }
      const step = tick * 0.00028 * (index % 2 === 0 ? 1 : -0.7)
      const jitter = Math.sin((tick + index) * 0.8)
      return {
        ...vehicle,
        speed: Math.max(8, Math.round(vehicle.speed + jitter * 3)),
        position: [
          Number((vehicle.position[0] + Math.sin(tick * 0.25 + index) * 0.00035).toFixed(4)),
          Number((vehicle.position[1] + (step % 0.012)).toFixed(4)),
        ],
        updatedAt: formattedTime,
      }
    })
  }, [now, tick])

  const filteredVehicles = liveVehicles.filter((vehicle) => {
    const matchesQuery = `${vehicle.plate} ${vehicle.driver} ${vehicle.location} ${vehicle.group ?? ''}`.toLowerCase().includes(query.toLowerCase())
    const matchesGroup = groupFilter === 'Semua grup' || vehicle.group === groupFilter
    const matchesStatus = statusFilter === 'Semua status' || vehicle.status === statusFilter
    return matchesQuery && matchesGroup && matchesStatus
  })

  const groupOptions = [
    'Semua grup',
    ...new Set(fallbackArmada.map((v) => v.group).filter((g): g is string => Boolean(g))),
  ]

  const statusOptions = [
    'Semua status',
    ...[...new Set(fallbackArmada.map((v) => v.status))].map((status) => ({
      value: status,
      label: status.replaceAll('_', ' '),
    })),
  ]

  return (
    <motion.div
      className="fleetora-liveview-full"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.3 }}
    >
      <div className="fleetora-map fleetora-liveview-map-wrap">
        <React.Suspense fallback={<div className="fleet-map-loading absolute inset-0 grid place-items-center text-[11px]" role="status">Memuat OpenStreetMap…</div>}>
          <FleetMap
            vehicles={filteredVehicles}
            selectedPlate={selectedPlate}
            onSelect={(plate) => setSelectedPlate(plate)}
            onOpenDetail={() => onNavigate('Journal Trip')}
            scrollWheelZoom={true}
            showPopup={true}
            panToSelected={true}
            zoomPosition="topright"
            invalidateKey={sidebarOpen}
            className="absolute inset-0"
          />
        </React.Suspense>

        <div className="fleetora-liveview-topbadge">
          <span className="fleetora-live-dot" aria-hidden="true" />
          <span>Simulasi real-time · Scroll untuk zoom</span>
        </div>

        {!sidebarOpen && (
          <button
            type="button"
            className="fleetora-liveview-show-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Tampilkan daftar armada"
          >
            <PanelLeftOpen size={15} />
            <span>Armada ({filteredVehicles.length})</span>
          </button>
        )}

        {sidebarOpen && (
          <motion.aside
            className="fleetora-liveview-sidebar"
            aria-label="Pencarian dan daftar armada"
            initial={prefersReducedMotion ? false : { opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.28, delay: prefersReducedMotion ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="fleetora-liveview-sidebar-head">
              <div>
                <h2>Liveview Armada</h2>
                <p>{filteredVehicles.length} unit tampil · Data simulasi</p>
              </div>
              <button
                type="button"
                className="fleetora-panel-more"
                aria-label="Sembunyikan sidebar armada"
                onClick={() => setSidebarOpen(false)}
              >
                <PanelLeftClose size={14} />
              </button>
            </div>

            <div className="fleetora-liveview-filters">
              <label className="fleetora-filter-search">
                <Search size={14} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari plat, driver, atau lokasi..."
                  aria-label="Cari plat, driver, atau lokasi"
                />
              </label>
              <div className="fleetora-liveview-filter-row">
                <SelectMenu
                  ariaLabel="Filter grup kendaraan"
                  value={groupFilter}
                  onChange={setGroupFilter}
                  options={groupOptions}
                  size="sm"
                  className="min-w-0 flex-1"
                />
                <SelectMenu
                  ariaLabel="Filter status armada"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={statusOptions}
                  size="sm"
                  className="min-w-0 flex-1"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="!h-[34px] !w-[34px] shrink-0 !rounded-[10px]"
                  aria-label="Reset filter armada"
                  onClick={() => {
                    setQuery('')
                    setGroupFilter('Semua grup')
                    setStatusFilter('Semua status')
                    onNotify?.('Filter direset', 'Menampilkan semua grup dan status armada.', 'info')
                  }}
                >
                  <SlidersHorizontal size={14} />
                </Button>
              </div>
            </div>

            <div className="fleetora-liveview-list">
              {filteredVehicles.map((vehicle) => (
                <button
                  type="button"
                  key={vehicle.plate}
                  onClick={() => setSelectedPlate(vehicle.plate)}
                  className={`fleetora-vehicle-item ${selectedPlate === vehicle.plate ? 'is-selected' : ''}`}
                >
                  <span className="fleetora-vehicle-icon">
                    <Truck size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[11px]">{vehicle.plate}</b>
                    <small className="fleetora-muted mt-0.5 block truncate text-[10px]">
                      {vehicle.driver}{vehicle.group ? ` · ${vehicle.group}` : ''}
                    </small>
                    <small className="fleetora-soft mt-0.5 block truncate text-[9px]">
                      {vehicle.location} · {vehicle.speed} km/jam
                    </small>
                  </span>
                  <Badge variant={vehicle.status === 'DITAHAN' ? 'danger' : vehicle.status === 'OFFLINE' ? 'neutral' : 'info'}>
                    {vehicle.status.replaceAll('_', ' ')}
                  </Badge>
                </button>
              ))}
              {filteredVehicles.length === 0 && (
                <p className="fleetora-muted p-6 text-center text-[11px]">Tidak ada armada yang cocok dengan filter.</p>
              )}
            </div>
          </motion.aside>
        )}
      </div>
    </motion.div>
  )
}

function Journal({ onNavigate }: { onNavigate: (name: string) => void }) {
  return (
    <>
      <PageHeader
        title="Journal Trip"
        description="TRP-2401 · B 9123 UT · Gudang A — Toko Melati"
        action="Kembali ke trip"
        onAction={() => onNavigate('Ringkasan Trip')}
      />
      <DemoBanner />
      <div className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
        <Panel index={2} title="Timeline checkpoint" detail="Semua waktu dalam WIB">
          <div className="p-5">
            {checkpoints.map((point, i) => (
              <div key={point.name} className="relative grid grid-cols-[28px_1fr_auto] gap-3 pb-7 last:pb-0">
                <div className="relative flex justify-center">
                  <span className={`fleetora-journal-dot ${i < 3 ? 'is-done' : 'is-upcoming'}`}>
                    {i < 3 ? <Check size={13} /> : <MapPin size={13} />}
                  </span>
                  {i < checkpoints.length - 1 && <span className="fleetora-journal-line" />}
                </div>
                <div>
                  <b className="text-[11px]">{point.name}</b>
                  <p className="fleetora-muted mt-1 text-[10px]">
                    {point.type} · Target {point.target} · Aktual {point.actual}
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant={i < 3 ? 'success' : 'neutral'}>{point.status}</Badge>
                  <p className="fleetora-muted mt-2 text-[10px]">{point.delta}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel index={3} title="Ringkasan perjalanan" detail="Data trip terpilih">
          <div className="grid grid-cols-2 gap-3 p-4">
            {[
              ['Driver', 'Budi Santoso'],
              ['Armada', 'B 9123 UT'],
              ['Customer', 'Toko Melati'],
              ['Jarak tempuh', '126 km'],
              ['Berangkat', '06:54 WIB'],
              ['ETA', '09:30 WIB'],
            ].map(([label, value]) => (
              <div className="fleetora-subcard" key={label}>
                <span className="fleetora-muted block text-[10px]">{label}</span>
                <b className="mt-1 block text-[11px]">{value}</b>
              </div>
            ))}
          </div>
          <div className="fleetora-subcard-footer">
            <h3 className="text-[11px] font-semibold">Catatan dispatcher</h3>
            <p className="fleetora-muted mt-1.5 text-[11px] leading-5">
              Checkpoint berikutnya berada di Toko Melati. Pantau waktu kedatangan sesuai target.
            </p>
          </div>
        </Panel>
      </div>
    </>
  )
}

function TenkoForm({ onNotify }: { onNotify?: NotifyFn }) {
  const [submitted, setSubmitted] = React.useState(false)
  const [driver, setDriver] = React.useState('')
  const [checks, setChecks] = React.useState([false, false, false, false])
  const completed = checks.filter(Boolean).length

  const driverOptions: SelectOption[] = [
    { value: 'Budi Santoso — B 9123 UT', label: 'Budi Santoso — B 9123 UT', hint: 'TRP-2401 · Toko Melati' },
    { value: 'Rudi Hartono — B 4451 TX', label: 'Rudi Hartono — B 4451 TX', hint: 'TRP-2402 · PT Samudra Logistik' },
    { value: 'Agus Prasetyo — B 7822 KJ', label: 'Agus Prasetyo — B 7822 KJ', hint: 'TRP-2403 · Pabrik Cikarang' },
  ]

  const submitTenko = () => {
    setSubmitted(true)
    onNotify?.('Tenko tersimpan', `Pemeriksaan ${driver} dicatat pada 09 Des 2026, 09:30 WIB.`, 'success', 'Riwayat Tenko')
  }

  return (
    <>
      <PageHeader title="Input Tenko" description="Pemeriksaan driver sebelum keberangkatan · Template standar v1" />
      <DemoBanner />
      <div className="mx-auto max-w-[860px]">
        <Panel index={2} title="Pemeriksaan driver" detail={`Progress ${completed} dari ${checks.length} item selesai`}>
          <div className="space-y-4 p-4 md:p-6">
            <div className="block text-[11px] font-medium">
              <span className="mb-2 block">Pilih driver dan trip</span>
              <SelectMenu
                ariaLabel="Pilih driver dan trip"
                value={driver}
                onChange={setDriver}
                placeholder="Pilih driver..."
                options={driverOptions}
                size="md"
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              {[
                'Kondisi kesehatan driver baik',
                'Tidak ada indikasi alkohol',
                'Kondisi kendaraan layak jalan',
                'Dokumen perjalanan tersedia',
              ].map((label, i) => (
                <label key={label} className="fleetora-check-row">
                  <input
                    type="checkbox"
                    checked={checks[i]}
                    onChange={(e) => setChecks(checks.map((v, j) => (j === i ? e.target.checked : v)))}
                    className="fleetora-checkbox"
                  />
                  <span className="flex-1 text-[11px]">{label}</span>
                  <span className="fleetora-muted text-[10px]">Wajib</span>
                </label>
              ))}
            </div>
            <label className="block text-[11px] font-medium">
              Catatan pemeriksaan
              <textarea
                className="fleetora-textarea mt-2"
                placeholder="Tambahkan catatan bila diperlukan"
              />
            </label>
            <div className="fleetora-form-footer">
              <span className="fleetora-muted text-[11px]">Hasil pemeriksaan akan disimpan sebagai record baru.</span>
              <Button disabled={!driver || completed < checks.length || submitted} size="sm" onClick={submitTenko}>
                {submitted ? (
                  <>
                    <Check size={14} />
                    Tersimpan
                  </>
                ) : (
                  'Simpan hasil Tenko'
                )}
              </Button>
            </div>
            {submitted && (
              <div role="status" className="fleetora-status-alert is-success">
                <CheckCircle2 size={15} />
                <span>Tenko demo tersimpan pada 09 Des 2026, 09:30 WIB. Catatan ini tidak dapat ditimpa.</span>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </>
  )
}

function SettingsView({ name, onNotify }: { name: string; onNotify?: NotifyFn }) {
  const checksheet = name.includes('Template')
  const users = name.includes('Role') || name.includes('Pengguna')
  const title = checksheet ? 'Template Checksheet Tenko' : users ? 'Pengguna & Role' : name.includes('Leadtime') ? 'Standar Leadtime' : name
  const actionLabel = checksheet ? 'Tambah item' : users ? 'Undang pengguna' : 'Tambah standar'

  return (
    <>
      <PageHeader
        title={title}
        description="Pengaturan berlaku pada tenant aktif. Setiap perubahan perlu dicatat pada audit log."
        action={actionLabel}
        onAction={() => onNotify?.(actionLabel, 'Perubahan konfigurasi akan mencatat pelaku dan waktu di audit log.', 'info')}
      />
      <DemoBanner />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel
          index={2}
          title={checksheet ? 'Daftar item pemeriksaan' : users ? 'Pengguna tenant' : 'Konfigurasi standar'}
          detail="Perubahan tidak mengubah catatan historis"
        >
          {checksheet ? (
            <div className="fleetora-list-divide">
              {[
                ['Kondisi kesehatan', 'YA_TIDAK', 'Wajib'],
                ['Tekanan darah', 'ANGKA', 'Opsional'],
                ['Hasil alkohol', 'PILIHAN', 'Wajib'],
                ['Kelayakan kendaraan', 'YA_TIDAK', 'Wajib'],
              ].map(([label, type, req]) => (
                <div key={label} className="flex min-h-14 items-center justify-between gap-3 px-4">
                  <div>
                    <b className="block text-[11px]">{label}</b>
                    <span className="fleetora-muted mt-0.5 block text-[10px]">
                      Input {type} · {req}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="fleetora-module-link"
                    onClick={() => onNotify?.('Edit item checksheet', `Menyiapkan perubahan versi baru untuk "${label}".`, 'info')}
                  >
                    Ubah
                  </button>
                </div>
              ))}
            </div>
          ) : users ? (
            <div className="overflow-x-auto">
              <table className="fleetora-module-table min-w-[540px]">
                <thead>
                  <tr>
                    {['Nama', 'Email', 'Role', 'Status'].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Rina Sari', 'rina@fleetora.demo', 'Admin klien', 'Aktif'],
                    ['Dimas Putra', 'dimas@fleetora.demo', 'Dispatcher', 'Aktif'],
                    ['Adi Nugraha', 'adi@fleetora.demo', 'Petugas Tenko', 'Aktif'],
                  ].map((r) => (
                    <tr key={r[0]}>
                      {r.map((v, i) => (
                        <td key={i}>{i === 3 ? <Badge variant="success">{v}</Badge> : v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="fleetora-module-table min-w-[600px]">
                <thead>
                  <tr>
                    {['Customer', 'Rute', 'Standar', 'Toleransi', 'Berlaku mulai'].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Toko Melati', 'Gudang A — Toko Melati', '4 jam', '15 menit', '01 Des 2026'],
                    ['PT Samudra Logistik', 'Gudang A — Pelabuhan', '5 jam', '20 menit', '01 Des 2026'],
                  ].map((r) => (
                    <tr key={r[0]}>
                      {r.map((v, i) => (
                        <td key={i}>{i === 0 ? <b>{v}</b> : v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel index={3} title="Panduan perubahan" detail="Kontrol konfigurasi">
          <div className="fleetora-muted space-y-3 p-4 text-[11px] leading-5">
            <p>
              Versi konfigurasi saat ini: <b className="fleetora-text-strong">v1.4</b>
            </p>
            <p>Perubahan hanya berlaku untuk data dan trip baru setelah tanggal efektif.</p>
            <p>Setiap perubahan menyimpan pelaku, waktu, nilai sebelumnya, dan alasan.</p>
            <Badge variant="warning">Audit log aktif</Badge>
          </div>
        </Panel>
      </div>
    </>
  )
}

function Analytics({ name }: { name: string }) {
  const co2 = name.includes('Emisi')
  const eco = name.includes('Eco')
  const title = co2 ? 'Emisi CO₂' : eco ? 'Eco Driving' : 'Leadtime'
  const [period, setPeriod] = React.useState('01–09 Des 2026')
  const [customer, setCustomer] = React.useState('Semua customer')

  const metrics = co2
    ? [
        ['Estimasi emisi', '1.284 kg'],
        ['Emisi per km', '0,82 kg'],
        ['Jarak tercatat', '1.566 km'],
      ]
    : eco
      ? [
          ['Total event', '128'],
          ['Event per 100 km', '8,2'],
          ['Skor eco rata-rata', '84'],
        ]
      : [
          ['Trip selesai', '248'],
          ['Ontime', '86%'],
          ['Delay', '34'],
        ]

  return (
    <>
      <PageHeader
        title={title}
        description={
          co2
            ? 'Estimasi berbasis jarak GPS, konsumsi per kendaraan, dan faktor emisi.'
            : eco
              ? 'Ringkasan event smartphone ditampilkan sebagai estimasi.'
              : 'Performa trip terhadap standar customer dan rute.'
        }
      />
      <DemoBanner />
      <Reveal index={2}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SelectMenu
          ariaLabel="Pilih periode"
          value={period}
          onChange={setPeriod}
          options={['01–09 Des 2026', '09 Des 2026', '30 hari terakhir']}
          size="sm"
        />
        <SelectMenu
          ariaLabel="Pilih customer"
          value={customer}
          onChange={setCustomer}
          options={['Semua customer', 'Toko Melati', 'PT Samudra Logistik', 'Pabrik Cikarang']}
          size="sm"
        />
        {eco && <Badge variant="warning">Estimasi smartphone</Badge>}
        {co2 && <Badge variant="info">Metode: jarak × konsumsi × faktor emisi</Badge>}
      </div>
      </Reveal>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {metrics.map(([label, value], i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="fleetora-kpi-box"
          >
            <span className="fleetora-muted text-[11px]">{label}</span>
            <b className="fleetora-kpi-number mt-2.5 block text-2xl tabular-nums">{value}</b>
            <small className="fleetora-muted mt-1.5 block text-[10px]">Periode {period}</small>
          </motion.div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
        <Panel index={4} title={co2 ? 'Tren estimasi emisi' : 'Tren performa harian'} detail="Berdasarkan perjalanan selesai">
          <div className="p-4">
            <div className="fleetora-bar-chart">
              {[48, 65, 56, 78, 62, 88, 74, 96, 81].map((v, i) => (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${v}%` }}
                  transition={{ delay: i * 0.04, duration: 0.4 }}
                  key={i}
                  className="fleetora-bar-item"
                />
              ))}
            </div>
            <div className="fleetora-muted mt-2 flex justify-between text-[10px]">
              <span>01 Des</span>
              <span>03 Des</span>
              <span>05 Des</span>
              <span>07 Des</span>
              <span>09 Des</span>
            </div>
          </div>
        </Panel>
        <Panel index={5} title={co2 ? 'Faktor perhitungan' : 'Breakdown kategori'} detail="Ringkasan untuk periode terpilih">
          <div className="fleetora-list-divide">
            {(co2
              ? [
                  ['Jarak GPS', '1.566 km'],
                  ['Konsumsi asumsi', '4 km/liter'],
                  ['Faktor emisi', '2,68 kg/liter'],
                ]
              : eco
                ? [
                    ['Pengereman mendadak', '42 event'],
                    ['Overspeed', '38 event'],
                    ['Akselerasi berlebih', '31 event'],
                  ]
                : [
                    ['Toko Melati', '88% ontime'],
                    ['PT Samudra Logistik', '76% ontime'],
                    ['Pabrik Cikarang', '92% ontime'],
                  ]
            ).map(([a, b]) => (
              <div key={a} className="flex justify-between px-4 py-4 text-[11px]">
                <span className="fleetora-muted">{a}</span>
                <b>{b}</b>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  )
}

function TenkoDashboard({ onNavigate, onNotify }: { onNavigate: (name: string) => void; onNotify?: NotifyFn }) {
  return (
    <>
      <PageHeader
        title="Dashboard Tenko"
        description="Pantau pemeriksaan driver sebelum keberangkatan."
        action="Input Tenko"
        onAction={() => onNavigate('Input Tenko')}
      />
      <DemoBanner />
      <Reveal index={2}>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          ['Tenko selesai', '42', 'Hari ini'],
          ['Belum dilakukan', '5', '3 trip ditahan'],
          ['Hasil abnormal', '2', 'Perlu keputusan supervisor'],
        ].map(([a, b, c]) => (
          <div key={a} className="fleetora-kpi-box">
            <span className="fleetora-muted text-[11px]">{a}</span>
            <b className="fleetora-kpi-number mt-2 block text-3xl tabular-nums">{b}</b>
            <small className="fleetora-muted mt-1 block text-[10px]">{c}</small>
          </div>
        ))}
      </div>
      </Reveal>
      <TableView name="Riwayat Tenko" onNavigate={onNavigate} onNotify={onNotify} />
    </>
  )
}

export function FleetoraScreen({ name, onNavigate, onNotify }: Props) {
  if (name === 'Liveview') return <Liveview name={name} onNavigate={onNavigate} onNotify={onNotify} />
  if (name === 'Journal Trip') return <Journal onNavigate={onNavigate} />
  if (name === 'Input Tenko') return <TenkoForm onNotify={onNotify} />
  if (name === 'Dashboard Tenko') return <TenkoDashboard onNavigate={onNavigate} onNotify={onNotify} />
  if (name === 'Eco Driving') return <EcoDrivingPage onNavigate={onNavigate} onNotify={onNotify} />
  if (name === 'Planning Operasional') return <PlanningPage onNavigate={onNavigate} onNotify={onNotify} />
  if (name === 'Leadtime' || name === 'Emisi CO₂') return <Analytics name={name} />
  if (name === 'Standar Leadtime' || name === 'Template Checksheet' || name === 'Pengguna & Role' || name === 'Pengaturan') {
    return <SettingsView name={name} onNotify={onNotify} />
  }
  if (name === 'Riwayat Perjalanan' || name === 'Ringkasan Trip' || name === 'Riwayat Tenko' || name === 'Armada' || name === 'Driver') {
    return <TableView name={name} onNavigate={onNavigate} onNotify={onNotify} />
  }
  return <PageHeader title={name} description="Modul operasional Fleetora." />
}

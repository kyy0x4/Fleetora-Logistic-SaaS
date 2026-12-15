import React from 'react'
import ReactDOM from 'react-dom/client'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { BrowserRouter, Navigate, Route as RouterRoute, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimateUIProvider } from '@animate-ui/react/provider'
import {
  Activity, ArrowDownRight, ArrowRightLeft, ArrowUpRight, Bell, CalendarClock, CalendarDays,
  ChartNoAxesCombined, Check, ChevronDown, CircleAlert, CircleGauge, ClipboardCheck,
  Clock, Download, LayoutDashboard, Leaf, MapPin, Maximize2, Menu, Moon, Route,
  LogOut, Search, Settings, SlidersHorizontal, Sun, TableProperties, Truck, UserRound, Users, X,
} from 'lucide-react'
import './index.css'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SelectMenu } from '@/components/ui/select-menu'
import { Reveal } from '@/components/ui/reveal'
import {
  defaultAlertLogs,
  ToastNoticeBanner,
  type AlertLogItem,
  type AlertLogTone,
  type ToastNotice,
} from '@/components/ui/alert-log'
import { FleetoraScreen } from '@/components/screens'
import { DashboardAnalytics } from '@/components/dashboard/dashboard-analytics'
import { LoginPage, hasDemoBypass, setDemoBypass } from '@/components/login-page'
import { supabase } from '@/lib/supabase'
import { useLeadtimeDailyTrend } from '@/components/dashboard/hooks'
import type { FleetVehicle } from '@/components/fleet-map'

const FleetMap = React.lazy(() => import('@/components/fleet-map').then(({ FleetMap: Map }) => ({ default: Map })))

const fallbackArmada: FleetVehicle[] = [
  { plate: 'B 9123 UT', driver: 'Budi Santoso', status: 'BERANGKAT', speed: 48, location: 'Jakarta Timur', position: [-6.2062, 106.9007] },
  { plate: 'B 4451 TX', driver: 'Rudi Hartono', status: 'DITAHAN', speed: 0, location: 'Gudang A', position: [-6.1366, 106.8798] },
  { plate: 'B 7822 KJ', driver: 'Agus Prasetyo', status: 'DI_TUJUAN', speed: 12, location: 'Toko Melati', position: [-6.333, 107.133] },
  { plate: 'B 2109 RF', driver: 'Andi Wijaya', status: 'OFFLINE', speed: 0, location: 'Pool Utama', position: [-6.245, 106.85] },
]

const trips = [
  { id: 'TRP-2401', plate: 'B 9123 UT', driver: 'Budi Santoso', customer: 'Toko Melati', route: 'Gudang A — Toko Melati', status: 'BERANGKAT', eta: '09:42 WIB', progress: 72 },
  { id: 'TRP-2402', plate: 'B 4451 TX', driver: 'Rudi Hartono', customer: 'PT Samudra Logistik', route: 'Gudang A — Pelabuhan', status: 'DITAHAN', eta: 'Ditahan', progress: 18 },
  { id: 'TRP-2403', plate: 'B 7822 KJ', driver: 'Agus Prasetyo', customer: 'Pabrik Cikarang', route: 'Pabrik Cikarang — Toko B', status: 'DI_TUJUAN', eta: '10:05 WIB', progress: 88 },
]

const navGroups = [
  { label: 'Ringkasan', items: [['Dashboard', LayoutDashboard]] },
  { label: 'Monitoring', items: [['Liveview', MapPin], ['Planning Operasional', CalendarClock], ['Riwayat Perjalanan', Route], ['Journal Trip', Activity], ['Ringkasan Trip', TableProperties]] },
  { label: 'Performa', items: [['Leadtime', CircleGauge], ['Eco Driving', Leaf], ['Emisi CO₂', ChartNoAxesCombined]] },
  { label: 'Tenko', items: [['Dashboard Tenko', ClipboardCheck], ['Input Tenko', ClipboardCheck], ['Riwayat Tenko', TableProperties]] },
  { label: 'Master Data', items: [['Armada', Truck], ['Driver', UserRound]] },
  { label: 'Pengaturan', items: [['Standar Leadtime', CircleGauge], ['Template Checksheet', ClipboardCheck], ['Pengguna & Role', Users], ['Pengaturan', Settings]] },
]

const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function slugifyMenuName(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return slug === 'dashboard' ? '' : slug
}

const NAME_TO_PATH = new Map<string, string>()
const PATH_TO_NAME = new Map<string, string>([['/', 'Dashboard']])
for (const group of navGroups) {
  for (const item of group.items) {
    const name = String(item[0])
    const path = `/${slugifyMenuName(name)}`
    NAME_TO_PATH.set(name, path)
    PATH_TO_NAME.set(path, name)
  }
}

function pathForMenu(name: string): string {
  return NAME_TO_PATH.get(name) ?? '/'
}

type LeadtimeRange = 'Hari' | 'Minggu' | 'Bulan' | 'Kuartal'
type ActivityTab = 'Trip' | 'Eco Driving' | 'Tenko'
type ActivityRow = {
  id: string
  subject: string
  detail: string
  plate: string
  driver: string
  time: string
  status: string
}

const activityRows: Record<ActivityTab, ActivityRow[]> = {
  Trip: [
    { id: 'TRP-2401', subject: 'Toko Melati', detail: 'Gudang A — Toko Melati', plate: 'B 9123 UT', driver: 'Budi Santoso', time: '09:42 WIB', status: 'BERANGKAT' },
    { id: 'TRP-2402', subject: 'PT Samudra Logistik', detail: 'Gudang A — Pelabuhan', plate: 'B 4451 TX', driver: 'Rudi Hartono', time: 'Ditahan', status: 'DITAHAN' },
    { id: 'TRP-2403', subject: 'Pabrik Cikarang', detail: 'Pabrik Cikarang — Toko B', plate: 'B 7822 KJ', driver: 'Agus Prasetyo', time: '10:05 WIB', status: 'DI_TUJUAN' },
    { id: 'TRP-2398', subject: 'Gudang Utara', detail: 'Gudang Utara — Depo Utama', plate: 'B 2109 RF', driver: 'Andi Wijaya', time: 'Terlambat 18 mnt', status: 'TERLAMBAT' },
  ],
  'Eco Driving': [
    { id: 'ECO-0912', subject: 'Pengereman mendadak', detail: 'Kecepatan 52 → 21 km/jam', plate: 'B 9123 UT', driver: 'Budi Santoso', time: '09:12 WIB', status: 'PERLU TINJAUAN' },
    { id: 'ECO-0855', subject: 'Overspeed', detail: 'Estimasi kecepatan di atas batas', plate: 'B 7822 KJ', driver: 'Agus Prasetyo', time: '08:55 WIB', status: 'PERINGATAN' },
    { id: 'ECO-0842', subject: 'Akselerasi berlebih', detail: 'Event terdeteksi dari smartphone', plate: 'B 4451 TX', driver: 'Rudi Hartono', time: '08:42 WIB', status: 'PERLU TINJAUAN' },
  ],
  Tenko: [
    { id: 'TNK-0910', subject: 'Pemeriksaan sebelum trip', detail: 'Hasil normal · 4 item selesai', plate: 'B 9123 UT', driver: 'Budi Santoso', time: '09:10 WIB', status: 'NORMAL' },
    { id: 'TNK-0852', subject: 'Pemeriksaan sebelum trip', detail: 'Pemeriksaan perlu ditinjau', plate: 'B 4451 TX', driver: 'Rudi Hartono', time: '08:52 WIB', status: 'ABNORMAL' },
    { id: 'TNK-0830', subject: 'Pemeriksaan sebelum trip', detail: 'Catatan supervisor tersedia', plate: 'B 7822 KJ', driver: 'Agus Prasetyo', time: '08:30 WIB', status: 'PERHATIAN' },
  ],
}

const tripCheckpoints: Record<string, { name: string; type: string; time: string; status: string }[]> = {
  'TRP-2401': [
    { name: 'Pool Utama', type: 'Titik awal', time: '06:54 WIB', status: 'SELESAI' },
    { name: 'Gudang A', type: 'Muat', time: '07:51 WIB', status: 'SELESAI' },
    { name: 'Rest Area KM 57', type: 'Transit', time: '08:38 WIB', status: 'SELESAI' },
    { name: 'Toko Melati', type: 'Bongkar', time: 'Target 09:30', status: 'BERIKUTNYA' },
  ],
  'TRP-2402': [
    { name: 'Pool Utama', type: 'Titik awal', time: '07:02 WIB', status: 'SELESAI' },
    { name: 'Gudang A', type: 'Pemeriksaan Tenko', time: '08:52 WIB', status: 'DITAHAN' },
    { name: 'Pelabuhan', type: 'Tujuan', time: 'Target 11:15', status: 'BERIKUTNYA' },
  ],
  'TRP-2403': [
    { name: 'Pabrik Cikarang', type: 'Titik awal', time: '07:18 WIB', status: 'SELESAI' },
    { name: 'Rest Area KM 39', type: 'Transit', time: '08:24 WIB', status: 'SELESAI' },
    { name: 'Toko B', type: 'Tujuan', time: 'Target 10:05', status: 'BERIKUTNYA' },
  ],
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase()
  const variant = /DITAHAN|TERLAMBAT|ABNORMAL/.test(normalized)
    ? 'danger'
    : /SELESAI|DI_TUJUAN|NORMAL|ONTIME/.test(normalized)
      ? 'success'
      : /PERLU|PERINGATAN|PERHATIAN/.test(normalized)
        ? 'warning'
        : 'info'

  return <Badge variant={variant}><span className="size-1.5 rounded-full bg-current" />{status.replaceAll('_', ' ')}</Badge>
}

function App() {
  const prefersReducedMotion = useReducedMotion()
  const routerNavigate = useNavigate()
  const location = useLocation()
  const menu = PATH_TO_NAME.get(location.pathname) ?? 'Dashboard'
  const [theme, setTheme] = React.useState<'night' | 'light'>(() => localStorage.getItem('fleetora-theme') === 'light' ? 'light' : 'night')
  const [sessionUser, setSessionUser] = React.useState<{ id: string; email?: string } | null>(null)
  const [authChecked, setAuthChecked] = React.useState(false)
  const [demoBypass, setDemoBypassState] = React.useState(() => hasDemoBypass())
  const [userProfile, setUserProfile] = React.useState<{ full_name: string | null; avatar_url: string | null; jabatan: string | null } | null>(null)

  React.useEffect(() => {
    if (!supabase) {
      setAuthChecked(true)
      return
    }
    let cancelled = false
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setSessionUser(data.session?.user ?? null)
      setAuthChecked(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user ?? null)
      setAuthChecked(true)
    })
    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [])

  React.useEffect(() => {
    if (!supabase || !sessionUser) {
      setUserProfile(null)
      return
    }
    let cancelled = false
    supabase
      .from('user_profiles')
      .select('full_name, avatar_url, jabatan')
      .eq('user_id', sessionUser.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setUserProfile(data as { full_name: string | null; avatar_url: string | null; jabatan: string | null })
      })
    return () => {
      cancelled = true
    }
  }, [sessionUser])

  const handleLogout = React.useCallback(() => {
    setDemoBypass(false)
    setDemoBypassState(false)
    void supabase?.auth.signOut()
    setSessionUser(null)
  }, [])

  const needsLogin = !!supabase && authChecked && !sessionUser && !demoBypass
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false)
  const [selectedTripId, setSelectedTripId] = React.useState(trips[0].id)
  const [leadtimeRange, setLeadtimeRange] = React.useState<LeadtimeRange>('Minggu')
  const [activityTab, setActivityTab] = React.useState<ActivityTab>('Trip')
  const [searchTerm, setSearchTerm] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('Semua status')
  const [filtersVisible, setFiltersVisible] = React.useState(false)
  const [alertLogOpen, setAlertLogOpen] = React.useState(false)
  const [alertLogs, setAlertLogs] = React.useState<AlertLogItem[]>(defaultAlertLogs)
  const [toast, setToast] = React.useState<ToastNotice | null>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const mainNavRef = React.useRef<HTMLElement>(null)
  const alertLogRef = React.useRef<HTMLDivElement>(null)

  const notify = React.useCallback((title: string, detail: string, tone: AlertLogTone = 'info', target?: string) => {
    setToast({ id: Date.now(), title, detail, tone })
    setAlertLogs((prev) => [
      { id: `LOG-${Date.now().toString().slice(-4)}`, title, detail, time: 'Baru saja', tone, target },
      ...prev.slice(0, 7),
    ])
  }, [])

  React.useEffect(() => {
    localStorage.setItem('fleetora-theme', theme)
  }, [theme])

  React.useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return

      if (!event.target.closest('.fleetora-nav-group')) {
        mainNavRef.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((group) => {
          group.open = false
        })
      }

      if (!event.target.closest('.fleetora-main-nav')) setMobileNavOpen(false)
      if (!alertLogRef.current?.contains(event.target)) setAlertLogOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return

      const openGroup = mainNavRef.current?.querySelector<HTMLDetailsElement>('details[open]')
      if (!openGroup && !mobileNavOpen && !alertLogOpen) return

      mainNavRef.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((group) => {
        group.open = false
      })
      setMobileNavOpen(false)
      setAlertLogOpen(false)
      openGroup?.querySelector('summary')?.focus()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileNavOpen, alertLogOpen])

  const dashRangeDays: Record<LeadtimeRange, number> = { Hari: 7, Minggu: 28, Bulan: 30, Kuartal: 90 }
  const dashEndIso = React.useMemo(() => {
    const t = new Date()
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
  }, [])
  const dashStartIso = React.useMemo(() => {
    const t = new Date(dashEndIso + 'T00:00:00')
    t.setDate(t.getDate() - (dashRangeDays[leadtimeRange] - 1))
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashEndIso, leadtimeRange])
  const { points: ltDashPoints, loading: ltDashLoading } = useLeadtimeDailyTrend({ start: dashStartIso, end: dashEndIso })
  const ltDashStats = React.useMemo(() => {
    let good = 0
    let evaluated = 0
    let tripsTotal = 0
    let best: { label: string; pct: number } | null = null
    for (const point of ltDashPoints) {
      const ev = point.ontime_count + point.advance_count + point.delay_count
      const g = point.ontime_count + point.advance_count
      good += g
      evaluated += ev
      tripsTotal += point.trips
      if (ev >= 5) {
        const pctValue = (g / ev) * 100
        if (!best || pctValue > best.pct) best = { label: point.label, pct: pctValue }
      }
    }
    const ontimePct = evaluated > 0 ? Math.round((good / evaluated) * 1000) / 10 : 0
    const weekCount = Math.min(14, Math.max(1, Math.ceil(dashRangeDays[leadtimeRange] / 7)))
    const cells = new Map<string, number | null>()
    const startMs = Date.parse(dashStartIso)
    for (const point of ltDashPoints) {
      const d = new Date(point.bucket + 'T00:00:00Z')
      const weekdayIdx = (d.getUTCDay() + 6) % 7
      const weekIdx = Math.floor((d.getTime() - startMs) / 86_400_000 / 7)
      if (weekIdx < 0 || weekIdx >= weekCount) continue
      const ev = point.ontime_count + point.advance_count + point.delay_count
      cells.set(`${weekdayIdx}-${weekIdx}`, ev > 0 ? Math.round(((point.ontime_count + point.advance_count) / ev) * 100) : null)
    }
    return { ontimePct, tripsTotal, best, weekCount, cells }
  }, [ltDashPoints, dashStartIso, leadtimeRange]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectedTrip = trips.find((trip) => trip.id === selectedTripId) ?? trips[0]
  const selectedVehicle = fallbackArmada.find((vehicle) => vehicle.plate === selectedTrip.plate) ?? fallbackArmada[0]
  const checkpoints = tripCheckpoints[selectedTrip.id] ?? []
  const driverInitials = selectedVehicle.driver.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const visibleRows = activityRows[activityTab].filter((row) => {
    const matchesSearch = `${row.id} ${row.subject} ${row.detail} ${row.plate} ${row.driver}`.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesSearch && (statusFilter === 'Semua status' || row.status === statusFilter)
  })

  const navigate = (nextMenu: string) => {
    setMobileNavOpen(false)
    setAlertLogOpen(false)
    void routerNavigate(pathForMenu(nextMenu))
  }

  const exportActivity = () => {
    const headers = ['ID', 'Aktivitas', 'Rincian', 'Armada', 'Driver', 'Waktu', 'Status']
    const rows = visibleRows.map((row) => [row.id, row.subject, row.detail, row.plate, row.driver, row.time, row.status])
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(','))
      .join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `fleetora-${activityTab.toLowerCase().replaceAll(' ', '-')}-demo.csv`
    link.click()
    URL.revokeObjectURL(url)
    notify('Ekspor CSV selesai', `${visibleRows.length} baris aktivitas ${activityTab} berhasil diunduh.`, 'success')
  }

  if (supabase && !authChecked) {
    return (
      <div className="fleetora-shell" data-theme={theme}>
        <div className="grid min-h-screen place-items-center" role="status" aria-label="Memuat sesi">
          <span className="fleetora-muted text-[11px]">Memuat…</span>
        </div>
      </div>
    )
  }

  if (needsLogin) {
    return (
      <div className="fleetora-shell" data-theme={theme}>
        <LoginPage
          onDemoBypass={() => {
            setDemoBypass(true)
            setDemoBypassState(true)
          }}
        />
      </div>
    )
  }

  return (
    <div className="fleetora-shell" data-theme={theme}>
      <div className="fleetora-frame">
        <header className="fleetora-topbar">
          <div className="fleetora-topbar-row">
            <button className="fleetora-brand" onClick={() => navigate('Dashboard')} aria-label="KMDI Monitoring Center, buka dashboard">
              <img src="/logo-kline.png" alt="KMDI Logistics" className="fleetora-brand-logo" />
            </button>

            <nav ref={mainNavRef} id="fleetora-main-nav" className={`fleetora-main-nav ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Navigasi utama">
              <button
                className={`fleetora-nav-link ${menu === 'Dashboard' ? 'is-active' : ''}`}
                aria-current={menu === 'Dashboard' ? 'page' : undefined}
                onClick={() => navigate('Dashboard')}
              >
                {menu === 'Dashboard' && (
                  <motion.span
                    aria-hidden="true"
                    className="fleetora-nav-indicator"
                    layoutId="fleetora-active-nav"
                    transition={prefersReducedMotion ? { duration: .01 } : { type: 'spring', stiffness: 420, damping: 36 }}
                  />
                )}
                {menu === 'Dashboard' && <span className="fleetora-nav-dot" aria-hidden="true" />}
                <span>Dashboard</span>
              </button>
              {navGroups.slice(1).map((group) => {
                const active = group.items.some(([label]) => label === menu)
                return (
                  <details className="fleetora-nav-group" key={group.label} name="fleetora-navigation-groups">
                    <summary className={`fleetora-nav-link ${active ? 'is-active' : ''}`}>
                      {active && (
                        <motion.span
                          aria-hidden="true"
                          className="fleetora-nav-indicator"
                          layoutId="fleetora-active-nav"
                          transition={prefersReducedMotion ? { duration: .01 } : { type: 'spring', stiffness: 420, damping: 36 }}
                        />
                      )}
                      {active && <span className="fleetora-nav-dot" aria-hidden="true" />}
                      <span>{group.label}</span><ChevronDown size={13} aria-hidden="true" />
                    </summary>
                    <div className="fleetora-nav-menu">
                      {group.items.map(([label, IconComponent]) => {
                        const Icon = IconComponent as React.ElementType
                        return (
                          <button
                            key={label as string}
                            aria-current={menu === label ? 'page' : undefined}
                            className={menu === label ? 'is-active' : ''}
                            onClick={(event) => {
                              navigate(label as string)
                              event.currentTarget.closest('details')?.removeAttribute('open')
                            }}
                          >
                            <Icon size={15} strokeWidth={1.8} /><span>{label as string}</span>
                          </button>
                        )
                      })}
                    </div>
                  </details>
                )
              })}
            </nav>

            <div className="fleetora-topbar-actions">
              <Button
                variant="ghost"
                size="icon"
                className="fleetora-icon-circle"
                aria-label="Cari aktivitas"
                onClick={() => {
                  navigate('Dashboard')
                  window.requestAnimationFrame(() => searchInputRef.current?.focus())
                }}
              >
                <Search size={17} />
              </Button>
              <div ref={alertLogRef} className="fleetora-alert-wrap">
                <Button
                  variant="ghost"
                  size="icon"
                  className="fleetora-icon-circle relative"
                  aria-label="Buka log peringatan operasional"
                  aria-expanded={alertLogOpen}
                  aria-haspopup="dialog"
                  onClick={() => setAlertLogOpen((prev) => !prev)}
                >
                  <Bell size={17} /><span className="fleetora-notification-dot" />
                </Button>
                {alertLogOpen && (
                  <div className="fleetora-alert-popover" role="dialog" aria-label="Log peringatan operasional">
                    <div className="fleetora-alert-popover-head">
                      <div>
                        <b>Log peringatan</b>
                        <small>{alertLogs.length} catatan terbaru · WIB</small>
                      </div>
                      <button
                        type="button"
                        className="fleetora-alert-popover-link"
                        onClick={() => navigate('Ringkasan Trip')}
                      >
                        Lihat trip <ArrowUpRight size={12} />
                      </button>
                    </div>
                    <div className="fleetora-alert-popover-list">
                      {alertLogs.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="fleetora-alert-item"
                          onClick={() => {
                            if (item.target) navigate(item.target)
                            else setAlertLogOpen(false)
                          }}
                        >
                          <span className={`fleetora-alert-tone is-${item.tone}`} aria-hidden="true" />
                          <span className="fleetora-alert-item-copy">
                            <b>{item.title}</b>
                            <small>{item.detail}</small>
                          </span>
                          <span className="fleetora-alert-item-time">{item.time}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="fleetora-icon-circle"
                aria-label={theme === 'night' ? 'Aktifkan mode terang' : 'Aktifkan mode malam'}
                aria-pressed={theme === 'light'}
                onClick={() => setTheme(theme === 'night' ? 'light' : 'night')}
              >
                {theme === 'night' ? <Sun size={17} /> : <Moon size={17} />}
              </Button>
              {sessionUser && (
                <Button variant="ghost" size="icon" className="fleetora-icon-circle" aria-label="Keluar" title="Keluar" onClick={handleLogout}>
                  <LogOut size={16} />
                </Button>
              )}
              <button className="fleetora-profile" aria-label="Buka pengaturan akun" onClick={() => navigate('Pengaturan')}>
                {sessionUser && userProfile?.avatar_url ? (
                  <img src={userProfile.avatar_url} alt="" className="fleetora-avatar" style={{ objectFit: 'cover', padding: 0 }} />
                ) : (
                  <span className="fleetora-avatar">
                    {sessionUser
                      ? (userProfile?.full_name ?? sessionUser.email ?? 'U').split(' ').slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase() || 'U'
                      : 'RS'}
                  </span>
                )}
                <span className="fleetora-profile-copy">
                  <b>{sessionUser ? (userProfile?.full_name ?? sessionUser.email?.split('@')[0] ?? 'Pengguna') : 'Rina Sari'}</b>
                  <small>{sessionUser ? (userProfile?.jabatan || sessionUser.email || 'Pengguna') : 'Admin operasional'}</small>
                </span>
                <ChevronDown size={14} />
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="fleetora-mobile-toggle fleetora-icon-circle"
                aria-label={mobileNavOpen ? 'Tutup navigasi' : 'Buka navigasi'}
                aria-controls="fleetora-main-nav"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen(!mobileNavOpen)}
              >
                {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
              </Button>
            </div>
          </div>
        </header>

        <main className="fleetora-main">
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <RouterRoute
                path="/"
                element={(
              <motion.div
                key="dashboard"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={prefersReducedMotion ? { duration: .01 } : { duration: .18, ease: [0.16, 1, 0.3, 1] }}
                className="fleetora-dashboard"
              >
                <section className="fleetora-overview">
                  <div className="fleetora-page-heading">
                    <h1>Tracking<br />Armada</h1>
                  </div>
                  <div className="fleetora-summary-metrics" aria-label="Ringkasan operasional">
                    {[
                      { label: 'Total Armada', value: '38', change: '+4 dari kemarin', positive: true, Icon: Truck },
                      { label: 'Trip Aktif', value: '12', change: '7 perlu perhatian', positive: false, Icon: MapPin },
                      { label: 'Leadtime Ontime', value: '86%', change: '+3,2%', positive: true, Icon: CircleGauge },
                    ].map(({ label, value, change, positive, Icon }, i) => (
                      <motion.article
                        className="fleetora-summary-metric"
                        key={label}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, delay: prefersReducedMotion ? 0 : i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <span className="fleetora-summary-icon"><Icon size={20} strokeWidth={1.6} /></span>
                        <span className="fleetora-summary-copy">
                          <small>{label}</small>
                          <span className="fleetora-summary-values">
                            <strong>{value}</strong>
                            <em className={positive ? 'is-positive' : 'is-negative'}>
                              {change}
                              {positive ? <ArrowUpRight size={11} aria-hidden="true" /> : <ArrowDownRight size={11} aria-hidden="true" />}
                            </em>
                          </span>
                        </span>
                      </motion.article>
                    ))}
                  </div>
                </section>

                <Reveal index={2}>
                <section className="fleetora-command-bar" aria-label="Filter dan tindakan">
                  <div className="fleetora-date-button" role="group" aria-label="Periode 09 Desember 2026">
                    <span className="fleetora-command-icon"><CalendarDays size={16} /></span>
                    <span className="fleetora-command-meta">
                      <b>Operasional Armada</b>
                      <small>Rabu, 09 Desember 2026 · WIB</small>
                    </span>
                  </div>
                  <button className="fleetora-alert-button" onClick={() => navigate('Ringkasan Trip')}>
                    <CircleAlert size={15} /><span>7 trip perlu perhatian</span>
                  </button>
                  <div className="fleetora-command-actions">
                    <Button variant="secondary" size="icon" aria-label={filtersVisible ? 'Sembunyikan filter' : 'Tampilkan filter'} onClick={() => setFiltersVisible(!filtersVisible)}>
                      <SlidersHorizontal size={15} />
                    </Button>
                    <Button variant="secondary" size="sm" onClick={exportActivity}><Download size={14} />Ekspor</Button>
                    <Button size="sm" onClick={() => navigate('Liveview')}>Buka Liveview</Button>
                  </div>
                </section>
                </Reveal>

                <section className="fleetora-workspace-grid" aria-label="Ringkasan armada dan trip">
                  <motion.article
                    className="fleetora-panel fleetora-analytics-panel"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, delay: prefersReducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="fleetora-panel-heading">
                      <h2>Leadtime</h2>
                      <div className="fleetora-panel-controls">
                        <div className="fleetora-range-tabs" role="tablist" aria-label="Rentang waktu leadtime">
                          {(['Hari', 'Minggu', 'Bulan', 'Kuartal'] as LeadtimeRange[]).map((range) => (
                            <button
                              key={range}
                              role="tab"
                              aria-selected={leadtimeRange === range}
                              className={leadtimeRange === range ? 'is-active' : ''}
                              onClick={() => setLeadtimeRange(range)}
                            >
                              {range}
                            </button>
                          ))}
                        </div>
                        <button className="fleetora-panel-more" aria-label="Buka analitik leadtime" onClick={() => navigate('Leadtime')}><ArrowUpRight size={15} /></button>
                      </div>
                    </div>
                    <div className="fleetora-analytics-stats">
                      <div><strong>{ltDashLoading ? '…' : `${Number(ltDashStats.ontimePct.toFixed(1)).toLocaleString('id-ID')}%`}<ArrowUpRight size={13} aria-hidden="true" /></strong><small>Ontime + Advance</small></div>
                      <div><strong>{ltDashLoading ? '…' : ltDashStats.tripsTotal.toLocaleString('id-ID')}</strong><small>Trip selesai</small></div>
                      <div><strong>{ltDashLoading ? '…' : ltDashStats.best ? `${Number(ltDashStats.best.pct.toFixed(0)).toLocaleString('id-ID')}%` : '—'}</strong><small>{ltDashStats.best ? `Terbaik · ${ltDashStats.best.label}` : 'Terbaik'}</small></div>
                    </div>
                    <div className="fleetora-heatmap" role="img" aria-label={`Heatmap persentase ontime leadtime per hari dalam seminggu, ${dashRangeDays[leadtimeRange]} hari terakhir`}>
                      {days.map((dayLabel, rowIndex) => (
                        <div className="fleetora-heat-row" key={dayLabel}>
                          <span>{dayLabel}</span>
                          <div className="fleetora-heat-cells">
                            {Array.from({ length: ltDashStats.weekCount }, (_, cellIndex) => {
                              const value = ltDashStats.cells.get(`${rowIndex}-${cellIndex}`)
                              const level = value === null || value === undefined ? 0 : Math.min(4, Math.floor(value / 20))
                              return (
                                <span
                                  aria-hidden="true"
                                  className={`fleetora-heat-cell level-${level}`}
                                  key={`${dayLabel}-${cellIndex}`}
                                  title={value === null || value === undefined ? `${dayLabel} · tidak ada data` : `${dayLabel} · minggu ke-${cellIndex + 1} · ${value}% ontime`}
                                />
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.article>

                  <motion.article
                    className="fleetora-panel fleetora-history-panel"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, delay: prefersReducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="fleetora-panel-heading">
                      <h2>Riwayat perjalanan</h2>
                      <button className="fleetora-panel-more" aria-label="Buka detail trip" onClick={() => navigate('Journal Trip')}><ArrowUpRight size={15} /></button>
                    </div>
                    <motion.div
                      key={selectedTrip.id}
                      initial={prefersReducedMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={prefersReducedMotion ? { duration: .01 } : { duration: .18, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="fleetora-selected-trip">
                        <span><small>ID Trip</small><b>{selectedTrip.id}</b></span>
                        <StatusBadge status={selectedTrip.status} />
                      </div>
                      <div className="fleetora-checkpoint-list">
                        {checkpoints.map((checkpoint, index) => (
                          <div className={`fleetora-checkpoint ${checkpoint.status === 'BERIKUTNYA' ? 'is-upcoming' : ''} ${checkpoint.status === 'DITAHAN' ? 'is-held' : ''}`} key={checkpoint.name}>
                            <span className="fleetora-checkpoint-marker">{checkpoint.status === 'SELESAI' ? <Check size={9} /> : <i />}</span>
                            <span className="fleetora-checkpoint-copy"><b>{checkpoint.name}</b><small>{checkpoint.type}</small></span>
                            <span className="fleetora-checkpoint-time">{checkpoint.time}</span>
                            {index < checkpoints.length - 1 && <span className="fleetora-checkpoint-line" />}
                          </div>
                        ))}
                      </div>
                      <div className="fleetora-trip-meta">
                        <div className="fleetora-trip-meta-row">
                          <span className="fleetora-trip-meta-icon"><ArrowRightLeft size={14} /></span>
                          <span><small>Rute</small><b>{selectedTrip.route}</b></span>
                        </div>
                        <button className="fleetora-trip-meta-row is-clickable" onClick={() => navigate('Journal Trip')}>
                          <span className="fleetora-trip-meta-icon"><Clock size={14} /></span>
                          <span><small>Estimasi tiba (ETA)</small><b>{selectedTrip.eta}</b></span>
                          <ArrowUpRight size={14} className="fleetora-trip-meta-arrow" />
                        </button>
                      </div>
                    </motion.div>
                  </motion.article>

                  <div className="fleetora-right-stack">
                    <motion.article
                      className="fleetora-panel fleetora-map-card"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, delay: prefersReducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="fleetora-map fleetora-map-compact">
                        <React.Suspense fallback={<div className="fleet-map-loading" role="status">Memuat OpenStreetMap…</div>}>
                          <FleetMap vehicles={fallbackArmada} selectedPlate={selectedVehicle.plate} onSelect={(plate) => {
                            const trip = trips.find((item) => item.plate === plate)
                            if (trip) setSelectedTripId(trip.id)
                          }} />
                        </React.Suspense>
                        <span className="fleetora-map-label"><i />Simulasi</span>
                        <button className="fleetora-map-expand" aria-label="Buka Liveview penuh" onClick={() => navigate('Liveview')}>
                          <Maximize2 size={14} />
                        </button>
                      </div>
                    </motion.article>

                    <motion.article
                      className="fleetora-panel fleetora-courier-card"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, delay: prefersReducedMotion ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <span className="fleetora-courier-avatar">{driverInitials}</span>
                      <span className="fleetora-courier-copy">
                        <small>Driver · {selectedVehicle.plate}</small>
                        <b>{selectedVehicle.driver}</b>
                        <em>{selectedVehicle.location} · {selectedVehicle.speed} km/jam</em>
                      </span>
                      <div className="fleetora-courier-actions">
                        <button className="fleetora-panel-more" aria-label="Buka Journal Trip" onClick={() => navigate('Journal Trip')}><Route size={14} /></button>
                        <button className="fleetora-panel-more" aria-label="Buka Liveview" onClick={() => navigate('Liveview')}><MapPin size={14} /></button>
                      </div>
                    </motion.article>
                  </div>
                </section>

                <DashboardAnalytics onNavigate={navigate} />

                <Reveal index={8}>
                <section className="fleetora-activity-section" aria-label="Aktivitas terbaru">
                  <div className="fleetora-activity-heading">
                    <div className="fleetora-activity-title"><h2>Aktivitas terbaru</h2></div>
                    <div className="fleetora-activity-tabs" role="tablist" aria-label="Jenis aktivitas">
                      {(['Trip', 'Eco Driving', 'Tenko'] as ActivityTab[]).map((tab) => (
                        <button key={tab} role="tab" aria-selected={activityTab === tab} className={activityTab === tab ? 'is-active' : ''} onClick={() => {
                          setActivityTab(tab)
                          setSearchTerm('')
                          setStatusFilter('Semua status')
                        }}>{tab}</button>
                      ))}
                    </div>
                    <div className="fleetora-activity-tools">
                      <label className="fleetora-search-field">
                        <Search size={14} />
                        <input ref={searchInputRef} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Cari aktivitas..." aria-label="Cari aktivitas" />
                      </label>
                      {filtersVisible && (
                        <SelectMenu
                          ariaLabel="Filter status"
                          value={statusFilter}
                          onChange={setStatusFilter}
                          options={[
                            'Semua status',
                            ...[...new Set(activityRows[activityTab].map((row) => row.status))].map((status) => ({
                              value: status,
                              label: status.replaceAll('_', ' '),
                            })),
                          ]}
                        />
                      )}
                      <span className="fleetora-activity-count">1–{visibleRows.length} dari {visibleRows.length}</span>
                      <button className="fleetora-panel-more" aria-label="Buka semua aktivitas" onClick={() => navigate(activityTab === 'Trip' ? 'Ringkasan Trip' : activityTab === 'Eco Driving' ? 'Eco Driving' : 'Riwayat Tenko')}><ArrowUpRight size={14} /></button>
                    </div>
                  </div>
                  <div className="fleetora-table-wrap">
                    <table className="fleetora-table">
                      <thead><tr><th>Aktivitas</th><th>Rute / rincian</th><th>Armada</th><th>Driver</th><th>Waktu</th><th>Status</th><th><span className="sr-only">Detail</span></th></tr></thead>
                      <tbody>
                        {visibleRows.map((row) => (
                          <tr key={row.id} className={row.id === selectedTripId ? 'is-selected' : undefined} onClick={() => {
                            const trip = trips.find((item) => item.id === row.id)
                            if (trip) setSelectedTripId(trip.id)
                          }}>
                            <td><b>{row.subject}</b><small>{row.id}</small></td>
                            <td>{row.detail}</td>
                            <td>{row.plate}</td>
                            <td>{row.driver}</td>
                            <td>{row.time}</td>
                            <td><StatusBadge status={row.status} /></td>
                            <td><button className="fleetora-row-action" aria-label={`Buka detail ${row.id}`} onClick={(event) => {
                              event.stopPropagation()
                              navigate(activityTab === 'Trip' ? 'Journal Trip' : activityTab === 'Eco Driving' ? 'Eco Driving' : 'Riwayat Tenko')
                            }}><ArrowUpRight size={15} /></button></td>
                          </tr>
                        ))}
                        {visibleRows.length === 0 && <tr><td className="fleetora-empty-state" colSpan={7}>Tidak ada aktivitas yang cocok dengan pencarian ini.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>
                </Reveal>
              </motion.div>
                )}
              />
              {[...PATH_TO_NAME.entries()]
                .filter(([path]) => path !== '/')
                .map(([path, name]) => (
                  <RouterRoute
                    key={path}
                    path={path}
                    element={(
                      <motion.div
                        key={name}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={prefersReducedMotion ? { duration: .01 } : { duration: .16, ease: [0.16, 1, 0.3, 1] }}
                        className={name === 'Liveview' ? 'fleetora-liveview-host' : 'fleetora-module-content'}
                      >
                        <FleetoraScreen name={name} onNavigate={navigate} onNotify={notify} />
                      </motion.div>
                    )}
                  />
                ))}
              <RouterRoute path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </main>
        <ToastNoticeBanner toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <AnimateUIProvider reducedMotion="user">
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AnimateUIProvider>
  </React.StrictMode>,
)

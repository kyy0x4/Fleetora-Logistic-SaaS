import { ArrowRight, CalendarClock, CircleGauge, ClipboardCheck, Leaf } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/ui/reveal'
import { useDashboardSummary } from '@/components/dashboard/hooks'

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const FEATURES: { icon: typeof CircleGauge; title: string; detail: string }[] = [
  { icon: CircleGauge, title: 'Leadtime & Journal Trip', detail: 'Plan vs aktual per proses Outpool, In PDC, Delivery, Back to Pool — lengkap dengan reason delay.' },
  { icon: Leaf, title: 'Eco Driving', detail: 'Overspeed, pengereman, akselerasi, dan tikungan tajam per driver, lengkap dengan peta lokasi kejadian.' },
  { icon: CalendarClock, title: 'Planning Operasional', detail: 'Ritase harian per armada, driver, tujuan, dan jam keberangkatan terhadap rencana.' },
  { icon: ClipboardCheck, title: 'Tenko & Coaching', detail: 'Checksheet sebelum berangkat, hasil pemeriksaan, dan tindak lanjut pembinaan driver.' },
]

export function LandingPage({
  onLogin,
  onDemoBypass,
}: {
  onLogin: () => void
  onDemoBypass: () => void
}) {
  const { summary, live, loading } = useDashboardSummary()
  const showLive = live && !loading
  const fleetCount = showLive ? summary.total_armada.toLocaleString('id-ID') : '—'
  const ritaseCount = showLive ? summary.trip_total.toLocaleString('id-ID') : '—'

  return (
    <div className="fleetora-landing">
      <section className="fleetora-landing-hero">
        <header className="fleetora-landing-nav">
          <a href="#" className="flex items-center" aria-label="KMDI Logistics — beranda">
            <img src="/logo-kline.png" alt="KMDI Logistics" className="h-9 w-auto" />
          </a>
          <nav className="fleetora-landing-links" aria-label="Navigasi beranda">
            <a href="#fitur">Fitur</a>
            <a href="#statistik">Data operasional</a>
            <a href="#tentang">Tentang</a>
          </nav>
          <Button type="button" className="fleetora-landing-login" onClick={onLogin}>
            <span className="fleetora-landing-login-dot" aria-hidden="true" /> Masuk
          </Button>
        </header>

        <div className="fleetora-landing-hero-body">
          <Reveal index={1}>
            <h1 className="fleetora-landing-title">Semua ritase terpantau, dalam satu layar.</h1>
          </Reveal>

          <div className="fleetora-landing-bottomrow" id="statistik">
            <Reveal index={2}>
              <div>
                <p className="fleetora-landing-lead">
                  Monitoring armada car carrier KMDI — leadtime tiap proses, eco driving, tenko driver,
                  dan planning operasional dari data jurnal trip dan GPS.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button type="button" className="fleetora-landing-cta" onClick={onLogin}>
                    Masuk ke dashboard <ArrowRight size={15} aria-hidden="true" />
                  </Button>
                  <Button type="button" variant="ghost" className="fleetora-landing-ghost" onClick={onDemoBypass}>
                    Lihat mode demo
                  </Button>
                </div>
                <p className="fleetora-landing-note">
                  {showLive ? `Data operasional diperbarui ${formatShortDate(summary.ref_date)} · WIB` : 'Data operasional sejak Januari 2024'}
                </p>
              </div>
            </Reveal>

            <Reveal index={3}>
              <div className="fleetora-landing-stats">
                <div className="fleetora-landing-stat">
                  <strong>{showLive ? ritaseCount : loading ? '…' : '—'}</strong>
                  <span>Ritase hari operasional</span>
                </div>
                <div className="fleetora-landing-stat">
                  <strong>{showLive ? fleetCount : loading ? '…' : '—'}</strong>
                  <span>Armada terdaftar</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <main className="fleetora-landing-main">
        <section className="fleetora-landing-features" id="fitur" aria-label="Fitur utama">
          {FEATURES.map((f, i) => {
            const Icon = f.icon
            return (
              <Reveal key={f.title} index={Math.min(i + 2, 5)}>
                <div className="fleetora-landing-feature">
                  <span className="fleetora-landing-feature-icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <h2>{f.title}</h2>
                  <p>{f.detail}</p>
                </div>
              </Reveal>
            )
          })}
        </section>

        <footer className="fleetora-landing-footer" id="tentang">
          <span>© 2026 KMDI Logistics</span>
          <span>Zona WIB · UTC+7</span>
        </footer>
      </main>
    </div>
  )
}

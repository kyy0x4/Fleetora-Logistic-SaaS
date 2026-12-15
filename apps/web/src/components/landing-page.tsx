import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, CalendarClock, CircleGauge, ClipboardCheck, CloudFog, Leaf, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDashboardSummary } from '@/components/dashboard/hooks'

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Angka naik dari 0 saat pertama tampil (langsung final untuk reduced-motion). */
function useCountUp(target: number | null, duration = 900): number {
  const prefersReducedMotion = useReducedMotion()
  const [value, setValue] = React.useState(0)
  React.useEffect(() => {
    if (target === null) return
    if (prefersReducedMotion) {
      setValue(target)
      return
    }
    const start = performance.now()
    const timer = window.setInterval(() => {
      const p = Math.min((performance.now() - start) / duration, 1)
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p >= 1) window.clearInterval(timer)
    }, 16)
    return () => window.clearInterval(timer)
  }, [target, duration, prefersReducedMotion])
  return value
}

/** Fade naik sekali saat masuk viewport (section di bawah hero). */
function ScrollReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const prefersReducedMotion = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

const FEATURES: { icon: typeof CircleGauge; title: string; detail: string }[] = [
  { icon: CircleGauge, title: 'Leadtime & Journal Trip', detail: 'Plan vs aktual per proses Outpool, In PDC, Delivery, Back to Pool — lengkap dengan reason delay dan jurnal checkpoint tiap ritase.' },
  { icon: MapPin, title: 'Liveview & Riwayat', detail: 'Posisi armada dan riwayat perjalanan dari GPS, untuk menelusuri rute dan titik-titik checkpoint trip.' },
  { icon: Leaf, title: 'Eco Driving', detail: 'Overspeed, pengereman mendadak, akselerasi berlebih, dan tikungan tajam per driver, lengkap dengan peta lokasi kejadian.' },
  { icon: CalendarClock, title: 'Planning Operasional', detail: 'Ritase harian per armada, driver, tujuan, dan jam keberangkatan — terpantau terhadap rencana, bukan rekap manual.' },
  { icon: ClipboardCheck, title: 'Tenko & Coaching', detail: 'Checksheet sebelum berangkat, hasil pemeriksaan kesehatan driver, dan tindak lanjut pembinaan.' },
  { icon: CloudFog, title: 'Estimasi Emisi CO₂', detail: 'Perkiraan emisi dari jarak tempuh dan konsumsi tiap kendaraan, untuk reporting operasional.' },
]

export function LandingPage({
  onLogin,
  onDemoBypass,
}: {
  onLogin: () => void
  onDemoBypass: () => void
}) {
  const prefersReducedMotion = useReducedMotion()
  const { summary, live, loading } = useDashboardSummary()
  const showLive = live && !loading
  const ritaseAnimated = useCountUp(showLive ? summary.trip_total : null)
  const fleetAnimated = useCountUp(showLive ? summary.total_armada : null)
  const fleetCount = showLive ? fleetAnimated.toLocaleString('id-ID') : loading ? '…' : '—'
  const ritaseCount = showLive ? ritaseAnimated.toLocaleString('id-ID') : loading ? '…' : '—'

  const heroTransition = (delay: number) => ({
    duration: prefersReducedMotion ? 0.01 : 0.6,
    delay: prefersReducedMotion ? 0 : delay,
    ease: [0.22, 1, 0.36, 1] as const,
  })

  return (
    <div className="fleetora-landing">
      <section className="fleetora-landing-hero">
        <motion.img
          src="/landing-bg.jpg"
          alt=""
          aria-hidden="true"
          className="fleetora-landing-bgimg"
          initial={prefersReducedMotion ? false : { scale: 1.06, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 1.6, ease: 'easeOut' }}
        />
        <div className="fleetora-landing-overlay" aria-hidden="true" />

        <header className="fleetora-landing-nav">
          <a href="#" className="flex items-center" aria-label="KMDI Logistics — beranda">
            <span className="fleetora-landing-logo-chip">
              <img src="/logo-kline.png" alt="KMDI Logistics" className="h-8 w-auto" />
            </span>
          </a>
          <nav className="fleetora-landing-links" aria-label="Navigasi beranda">
            <a href="#fitur">Fitur</a>
            <a href="#tentang">Tentang</a>
            <a href="#kontak">Kontak</a>
          </nav>
          <Button type="button" onClick={onLogin}>
            Masuk <ArrowRight size={15} aria-hidden="true" />
          </Button>
        </header>

        <div className="fleetora-landing-hero-body">
          <motion.h1
            className="fleetora-landing-title"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={heroTransition(0.15)}
          >
            Semua ritase terpantau, dalam satu layar.
          </motion.h1>

          <motion.div
            className="fleetora-landing-bottomrow"
            id="statistik"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={heroTransition(0.35)}
          >
            <div>
              <p className="fleetora-landing-lead">
                Monitoring armada car carrier KMDI — leadtime tiap proses, eco driving, tenko driver,
                dan planning operasional dari data jurnal trip dan GPS.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button type="button" className="h-12 px-6" onClick={onLogin}>
                  Masuk ke dashboard <ArrowRight size={15} aria-hidden="true" />
                </Button>
                <Button type="button" variant="secondary" className="fleetora-landing-ghostbtn h-12 px-6" onClick={onDemoBypass}>
                  Lihat mode demo
                </Button>
              </div>
              <p className="fleetora-landing-note">
                {showLive ? `Data operasional diperbarui ${formatShortDate(summary.ref_date)} · WIB` : 'Data operasional sejak Januari 2024'}
              </p>
            </div>

            <div className="fleetora-landing-stats">
              <div className="fleetora-landing-stat">
                <strong>{ritaseCount}</strong>
                <span>Ritase hari operasional</span>
              </div>
              <div className="fleetora-landing-stat">
                <strong>{fleetCount}</strong>
                <span>Armada terdaftar</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <main className="fleetora-landing-main">
        <section id="fitur" aria-label="Fitur utama">
          <ScrollReveal>
            <div className="fleetora-landing-section-head">
              <h2>Fitur utama</h2>
              <p>Satu tempat untuk memantau pekerjaan harian armada — tanpa spreadsheet terpisah di tiap pool.</p>
            </div>
          </ScrollReveal>
          <div className="fleetora-landing-features">
            {FEATURES.map((f, i) => {
              const Icon = f.icon
              return (
                <ScrollReveal key={f.title} delay={Math.min(i, 5) * 0.07}>
                  <motion.div className="fleetora-landing-feature" whileHover={prefersReducedMotion ? undefined : { y: -4 }}>
                    <span className="fleetora-landing-feature-icon" aria-hidden="true">
                      <Icon size={18} strokeWidth={1.8} />
                    </span>
                    <h3>{f.title}</h3>
                    <p>{f.detail}</p>
                  </motion.div>
                </ScrollReveal>
              )
            })}
          </div>
        </section>

        <section id="tentang" aria-label="Tentang KMDI Logistics">
          <ScrollReveal>
            <div className="fleetora-landing-about">
              <div>
                <h2>Tentang KMDI Logistics</h2>
                <p>
                  KMDI Logistics mengoperasikan armada car carrier untuk distribusi kendaraan antarpool dan dealer.
                  Monitoring Center adalah alat internalnya: setiap ritase dicatat dari pool keluar, tiba di PDC,
                  selesai muat, sampai bongkar di tujuan — lalu dibandingkan dengan rencana.
                </p>
                <p>
                  Data yang tampil di sini berasal dari jurnal trip, leadtime, dan event eco driving smartphone driver.
                  Sejak Januari 2024 catatan itu terkumpul menjadi satu riwayat yang bisa ditelusuri kapan saja,
                  bukan hanya dari ingatan dispatcher.
                </p>
              </div>
              <dl className="fleetora-landing-facts">
                <div>
                  <dt>Armada terdaftar</dt>
                  <dd>{showLive ? summary.total_armada.toLocaleString('id-ID') : '—'} unit</dd>
                </div>
                <div>
                  <dt>Ritase per hari operasional</dt>
                  <dd>{showLive ? `${summary.trip_total.toLocaleString('id-ID')} ritase · ${formatShortDate(summary.ref_date)}` : '—'}</dd>
                </div>
                <div>
                  <dt>Pengguna</dt>
                  <dd>Owner · Senior · Staff · Viewer</dd>
                </div>
                <div>
                  <dt>Zona waktu operasional</dt>
                  <dd>WIB (UTC+7)</dd>
                </div>
              </dl>
            </div>
          </ScrollReveal>
        </section>

        <section id="kontak" aria-label="Kontak">
          <ScrollReveal>
            <div className="fleetora-landing-contact">
              <div>
                <h2>Butuh akun atau bantuan?</h2>
                <p>
                  Akun Monitoring Center dibuat oleh admin perusahaan — tidak ada pendaftaran mandiri.
                  Hubungi admin perusahaan Anda untuk pembuatan akun, reset kata sandi, atau perubahan peran.
                </p>
                <p className="fleetora-landing-contact-note">
                  Hanya ingin meninjau tampilannya? Mode demo tetap memakai data operasional yang sama, tanpa login.
                </p>
              </div>
              <div className="fleetora-landing-contact-actions">
                <Button type="button" className="h-12 px-6" onClick={onLogin}>
                  Masuk <ArrowRight size={15} aria-hidden="true" />
                </Button>
                <Button type="button" variant="secondary" className="h-12 px-6" onClick={onDemoBypass}>
                  Lihat mode demo
                </Button>
              </div>
            </div>
          </ScrollReveal>
        </section>

      </main>

      <footer className="fleetora-landing-footer">
        <span>© 2026 KMDI Logistics</span>
        <span>Zona WIB · UTC+7</span>
      </footer>
    </div>
  )
}

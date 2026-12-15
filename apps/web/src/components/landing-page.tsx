import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/ui/reveal'
import { useDashboardSummary } from '@/components/dashboard/hooks'

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

/* Ilustrasi car-carrier datar (vektor buatan sendiri, tajam di ukuran berapa pun). */
function CarCarrierArt() {
  return (
    <svg viewBox="0 0 1200 560" className="fleetora-landing-truck" role="img" aria-label="Truk car carrier KMDI mengangkut empat mobil">
      <defs>
        <g id="cc-car">
          <path
            d="M4 62 L20 38 L64 34 L92 14 L168 14 L196 34 L238 40 L256 56 L256 66 L214 66 A26 26 0 0 0 162 66 L96 66 A26 26 0 0 0 44 66 L4 66 Z"
            fill="currentColor"
          />
          <path d="M98 22 L128 22 L128 36 L84 38 Z M136 22 L164 22 L188 36 L136 36 Z" fill="#191a18" opacity="0.55" />
          <circle cx="70" cy="66" r="17" fill="#101110" />
          <circle cx="70" cy="66" r="8" fill="#55574f" />
          <circle cx="188" cy="66" r="17" fill="#101110" />
          <circle cx="188" cy="66" r="8" fill="#55574f" />
        </g>
      </defs>

      <ellipse cx="600" cy="496" rx="540" ry="16" fill="#000" opacity="0.4" />

      {/* trailer: dek bawah, tiang, dek atas + ramp depan */}
      <rect x="118" y="428" width="782" height="16" rx="3" fill="#2e302c" />
      <rect x="118" y="266" width="572" height="13" rx="3" fill="#2e302c" />
      <polygon points="690,266 884,356 884,370 690,280" fill="#2e302c" />
      <rect x="150" y="279" width="11" height="149" fill="#262824" />
      <rect x="430" y="279" width="11" height="149" fill="#262824" />
      <rect x="690" y="290" width="11" height="138" fill="#262824" />
      <rect x="118" y="440" width="782" height="5" fill="#f38d68" opacity="0.85" />

      {/* mobil di dek atas */}
      <use href="#cc-car" transform="translate(168,182) scale(1.05)" color="#8fa3bf" />
      <use href="#cc-car" transform="translate(462,182) scale(1.05)" color="#cfc8b8" />
      {/* mobil di dek bawah */}
      <use href="#cc-car" transform="translate(152,342) scale(1.18)" color="#f38d68" />
      <use href="#cc-car" transform="translate(478,342) scale(1.18)" color="#ece7db" />

      {/* kepala truk */}
      <path
        d="M892 472 L892 332 Q892 310 916 310 L1008 310 L1050 354 L1064 378 L1064 472 Z"
        fill="#ece7db"
      />
      <path d="M914 328 L998 328 L1030 360 L914 360 Z" fill="#22252a" />
      <rect x="1052" y="404" width="10" height="22" rx="3" fill="#f38d68" />
      <text x="918" y="408" fill="#191a18" fontFamily="Jost, sans-serif" fontSize="24" fontWeight="700" letterSpacing="3">
        KMDI
      </text>
      <rect x="820" y="444" width="300" height="18" fill="#232422" />
      <rect x="952" y="456" width="74" height="26" rx="8" fill="#3a3c38" />

      {/* roda */}
      {[
        [212, 472, 27], [266, 472, 27], [752, 472, 27], [806, 472, 27], [918, 472, 30], [1022, 472, 30],
      ].map(([cx, cy, r]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={r} fill="#101110" stroke="#43453f" strokeWidth="3" />
          <circle cx={cx} cy={cy} r={r * 0.42} fill="#55574f" />
          <circle cx={cx} cy={cy} r={r * 0.16} fill="#9a9b95" />
        </g>
      ))}

      {/* garis jalan */}
      <rect x="30" y="512" width="1140" height="3" fill="#ffffff" opacity="0.22" />
      {[70, 230, 390, 550, 710, 870, 1030].map((x, i) => (
        <rect key={x} x={x} y="524" width="84" height="6" rx="3" fill={i % 3 === 1 ? '#f38d68' : '#ffffff'} opacity={i % 3 === 1 ? 0.9 : 0.35} />
      ))}
    </svg>
  )
}

const FEATURES: { index: string; title: string; detail: string }[] = [
  { index: '01', title: 'Leadtime & Journal Trip', detail: 'Plan vs aktual per proses Outpool, In PDC, Delivery, Back to Pool — lengkap dengan reason delay.' },
  { index: '02', title: 'Eco Driving', detail: 'Overspeed, pengereman, akselerasi, dan tikungan tajam per driver, lengkap dengan peta lokasi kejadian.' },
  { index: '03', title: 'Planning Operasional', detail: 'Ritase harian per armada, driver, tujuan, dan jam keberangkatan terhadap rencana.' },
  { index: '04', title: 'Tenko & Coaching', detail: 'Checksheet sebelum berangkat, hasil pemeriksaan, dan tindak lanjut pembinaan driver.' },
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
      <header className="fleetora-landing-nav">
        <a href="#" className="flex items-center" aria-label="KMDI Logistics — beranda">
          <img src="/logo-kline.png" alt="KMDI Logistics" className="h-9 w-auto" />
        </a>
        <nav className="fleetora-landing-menu" aria-label="Navigasi beranda">
          <a href="#fitur">Fitur</a>
          <a href="#statistik">Data operasional</a>
          <a href="#tentang">Tentang</a>
        </nav>
        <Button type="button" className="fleetora-landing-login" onClick={onLogin}>
          Masuk <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </header>

      <main className="fleetora-landing-main">
        <div className="fleetora-landing-hero">
          <Reveal index={1}>
            <p className="fleetora-landing-kicker">KMDI Logistics — Monitoring Center</p>
            <h1 className="fleetora-landing-title">Semua ritase terpantau, dalam satu layar.</h1>
            <p className="fleetora-landing-sub">
              Monitoring armada car carrier KMDI: leadtime tiap proses, eco driving, tenko driver,
              dan planning operasional — dari data jurnal trip dan GPS, bukan perkiraan.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button type="button" className="fleetora-landing-cta" onClick={onLogin}>
                Masuk ke dashboard <ArrowRight size={15} aria-hidden="true" />
              </Button>
              <Button type="button" variant="ghost" className="fleetora-landing-ghost" onClick={onDemoBypass}>
                Lihat mode demo
              </Button>
            </div>
          </Reveal>

          <Reveal index={2}>
            <CarCarrierArt />
          </Reveal>
        </div>

        <div className="fleetora-landing-footrow" id="statistik">
          <p className="fleetora-landing-note">
            Data operasional sejak Jan 2024
            <span>{showLive ? `Diperbarui ${formatShortDate(summary.ref_date)} · WIB` : 'Hanya untuk akun perusahaan yang terdaftar'}</span>
          </p>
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
        </div>

        <section className="fleetora-landing-features" id="fitur" aria-label="Fitur utama">
          {FEATURES.map((f, i) => (
            <Reveal key={f.index} index={Math.min(i + 2, 5)}>
              <div className="fleetora-landing-feature">
                <span className="fleetora-landing-feature-index">{f.index}</span>
                <h2>{f.title}</h2>
                <p>{f.detail}</p>
              </div>
            </Reveal>
          ))}
        </section>

        <footer className="fleetora-landing-footer" id="tentang">
          <span>© 2026 KMDI Logistics</span>
          <span>Zona WIB · UTC+7</span>
        </footer>
      </main>
    </div>
  )
}

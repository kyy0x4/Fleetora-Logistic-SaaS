import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDashboardSummary } from '@/components/dashboard/hooks'
import { supabase } from '@/lib/supabase'

const DEMO_BYPASS_KEY = 'fleetora-demo-bypass'

export function hasDemoBypass(): boolean {
  try {
    return localStorage.getItem(DEMO_BYPASS_KEY) === '1'
  } catch {
    return false
  }
}

export function setDemoBypass(enabled: boolean) {
  try {
    if (enabled) localStorage.setItem(DEMO_BYPASS_KEY, '1')
    else localStorage.removeItem(DEMO_BYPASS_KEY)
  } catch {
    // storage tidak tersedia (private mode) — abaikan
  }
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

type FieldErrors = { email?: string; password?: string }

function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  const trimmed = email.trim()
  if (!trimmed) errors.email = 'Email wajib diisi.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) errors.email = 'Format email belum benar. Contoh: nama@perusahaan.co.id.'
  if (!password) errors.password = 'Kata sandi wajib diisi.'
  return errors
}

function mapAuthError(message: string): string {
  if (message === 'Invalid login credentials') return 'Email atau kata sandi salah. Periksa kembali, lalu coba lagi.'
  if (/rate limit/i.test(message)) return 'Terlalu banyak percobaan masuk. Tunggu sebentar, lalu coba lagi.'
  if (/failed to fetch|network/i.test(message)) return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.'
  return message
}

export function LoginPage({ onDemoBypass }: { onDemoBypass: () => void }) {
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [capsLock, setCapsLock] = React.useState(false)
  const emailRef = React.useRef<HTMLInputElement>(null)
  const passwordRef = React.useRef<HTMLInputElement>(null)
  const { summary, live, loading } = useDashboardSummary()

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase || submitting) return
    const errors = validateLogin(email, password)
    setFieldErrors(errors)
    setError(null)
    if (errors.email || errors.password) {
      ;(errors.email ? emailRef.current : passwordRef.current)?.focus()
      return
    }
    setSubmitting(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSubmitting(false)
    if (signInError) setError(mapAuthError(signInError.message))
    // Sukses: onAuthStateChange di App akan menutup halaman login otomatis.
  }

  const handleCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState?.('CapsLock') ?? false)
  }

  const showLive = live && !loading
  const fleetCount = showLive ? summary.total_armada.toLocaleString('id-ID') : '—'

  return (
    <div className="fleetora-login">
      <aside className="fleetora-login-poster">
        <div className="fleetora-login-poster-top">
          <span>
            <img src="/logo-kline.png" alt="KMDI Logistics" className="fleetora-login-logo fleetora-logo-on-dark" />
            <img src="/logo-kline-light.png" alt="" aria-hidden="true" className="fleetora-login-logo fleetora-logo-on-light" />
          </span>
          <span className="fleetora-login-micro">Sistem monitoring armada</span>
        </div>

        <div className="fleetora-login-big">
          <p className="fleetora-login-micro is-accent">Data sejak Jan 2024 · WIB</p>
          <h2 className="fleetora-login-headline">
            Pantau <span className="is-num">{showLive ? fleetCount : 'ratusan'}</span> armada dalam satu layar.
          </h2>
          <p className="fleetora-login-headsub">
            Ritase hari ini, posisi leadtime per proses, pelanggaran eco driving, dan hasil tenko driver.
            Angka di bawah ini dibaca langsung dari database operasional.
          </p>
        </div>

        <div>
          <dl className="fleetora-login-stats">
            <div className="fleetora-login-stat">
              <dt>Armada terdaftar</dt>
              <dd>{showLive ? fleetCount : loading ? '…' : '—'}</dd>
            </div>
            <div className="fleetora-login-stat">
              <dt>Ritase hari operasional</dt>
              <dd>{showLive ? summary.trip_total.toLocaleString('id-ID') : loading ? '…' : '—'}</dd>
            </div>
            <div className="fleetora-login-stat">
              <dt>Peran akun</dt>
              <dd className="is-text">owner · senior · staff · viewer</dd>
            </div>
          </dl>
          <p className="fleetora-login-micro fleetora-login-refdate">
            {showLive ? `Tanggal operasional ${formatShortDate(summary.ref_date)}` : 'Hanya untuk akun perusahaan yang terdaftar'}
          </p>
        </div>

        <span className="fleetora-login-edge" aria-hidden="true">KMDI Logistics — Monitoring Center</span>
      </aside>

      <main className="fleetora-login-formside">
        <div className="fleetora-login-forminner">
          <p className="fleetora-login-kicker">KMDI Logistics</p>
          <h1 className="fleetora-login-title">Masuk ke Monitoring Center</h1>
          <p className="fleetora-login-sub">
            Gunakan email kantor Anda. Akun dibuat oleh admin perusahaan, bukan pendaftaran mandiri.
          </p>

          <form className="fleetora-login-form" onSubmit={handleSubmit} noValidate>
            <div>
              <div className="fleetora-login-labelrow">
                <label htmlFor="fleetora-login-email" className="fleetora-login-label">Email kantor</label>
              </div>
              <Input
                ref={emailRef}
                id="fleetora-login-email"
                type="email"
                autoComplete="username"
                autoFocus
                value={email}
                placeholder="nama@perusahaan.co.id"
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'fleetora-login-email-error' : undefined}
                className={`fleetora-login-input${fieldErrors.email ? ' is-invalid' : ''}`}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
                }}
              />
              {fieldErrors.email && (
                <p id="fleetora-login-email-error" className="fleetora-login-fieldnote is-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="fleetora-login-labelrow">
                <label htmlFor="fleetora-login-password" className="fleetora-login-label">Kata sandi</label>
                <button
                  type="button"
                  className="fleetora-login-toggle"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
              <Input
                ref={passwordRef}
                id="fleetora-login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                placeholder="Kata sandi akun Anda"
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  [fieldErrors.password ? 'fleetora-login-password-error' : null, capsLock ? 'fleetora-login-caps' : null]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                className={`fleetora-login-input${fieldErrors.password ? ' is-invalid' : ''}`}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }))
                }}
                onKeyDown={handleCapsLock}
                onKeyUp={handleCapsLock}
                onBlur={() => setCapsLock(false)}
              />
              {fieldErrors.password && (
                <p id="fleetora-login-password-error" className="fleetora-login-fieldnote is-error" role="alert">
                  {fieldErrors.password}
                </p>
              )}
              {capsLock && (
                <p id="fleetora-login-caps" className="fleetora-login-fieldnote is-warn">
                  Caps Lock aktif. Huruf yang Anda ketik menjadi kapital.
                </p>
              )}
            </div>

            {error && (
              <div className="fleetora-login-error" role="alert">
                <b>Gagal masuk.</b>
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" className="fleetora-login-submit w-full" disabled={submitting}>
              {submitting ? 'Memeriksa akun…' : 'Masuk ke dashboard'}
            </Button>

            <div className="fleetora-login-divider" aria-hidden="true">Atau</div>

            <Button
              type="button"
              variant="secondary"
              className="fleetora-login-demo w-full"
              onClick={() => {
                setDemoBypass(true)
                onDemoBypass()
              }}
            >
              Lanjutkan dalam mode demo
            </Button>
            <p className="fleetora-login-microcopy">
              Mode demo melewati login untuk meninjau tampilan. Datanya tetap dari database yang sama, bukan data contoh.
              Lupa kata sandi? Hubungi admin perusahaan Anda untuk reset.
            </p>
          </form>
        </div>

        <footer className="fleetora-login-foot">
          <span>© 2026 KMDI Logistics</span>
          <span>Zona WIB · UTC+7</span>
        </footer>
      </main>
    </div>
  )
}

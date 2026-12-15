import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, LoaderCircle, LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

export function LoginPage({ onDemoBypass, onBack }: { onDemoBypass: () => void; onBack?: () => void }) {
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [capsLock, setCapsLock] = React.useState(false)
  const emailRef = React.useRef<HTMLInputElement>(null)
  const passwordRef = React.useRef<HTMLInputElement>(null)
  const prefersReducedMotion = useReducedMotion()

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

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_.95fr]" style={{ background: 'var(--frame-bg)' }}>
      <div className="relative h-56 overflow-hidden sm:h-72 lg:h-auto">
        <motion.img
          src="/login-illustration.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          initial={prefersReducedMotion ? false : { scale: 1.06, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 1.4, ease: 'easeOut' }}
        />
      </div>

      <div className="relative flex items-center justify-center overflow-hidden p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(520px 320px at 85% 8%, rgba(243,141,104,.20), transparent 65%), radial-gradient(460px 300px at 8% 92%, color-mix(in srgb, var(--text-primary) 10%, transparent), transparent 65%)',
          }}
        />
        <motion.div
          className="relative w-full max-w-[380px] rounded-[28px] p-7 sm:p-8"
          style={{
            background: 'linear-gradient(135deg, color-mix(in srgb, var(--text-primary) 10%, transparent), color-mix(in srgb, var(--text-primary) 4%, transparent))',
            border: '1px solid color-mix(in srgb, var(--text-primary) 18%, transparent)',
            backdropFilter: 'blur(18px) saturate(1.4)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22), 0 24px 48px rgba(0,0,0,.18)',
          }}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.5, delay: prefersReducedMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <img src="/logo-kline.png" alt="KMDI Logistics" className="h-9 w-auto" />
          <h1 className="font-heading mt-6 text-[28px] font-semibold leading-tight text-[var(--text-primary)]">Masuk</h1>
          <p className="mt-2 text-[12px] leading-5 text-[var(--text-muted)]">
            Gunakan akun perusahaan Anda untuk melanjutkan ke Monitoring Center.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 grid gap-4" noValidate>
            <div className="grid gap-1.5">
              <label htmlFor="fleetora-login-email" className="text-[11px] font-semibold text-[var(--text-muted)]">
                Email
              </label>
              <Input
                ref={emailRef}
                id="fleetora-login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
                }}
                placeholder="nama@perusahaan.co.id"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'fleetora-login-email-error' : undefined}
                className={`h-11 rounded-[12px] bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] backdrop-blur-sm${fieldErrors.email ? ' fleetora-login-input-invalid' : ''}`}
              />
              {fieldErrors.email && (
                <p id="fleetora-login-email-error" className="fleetora-login-fieldnote is-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="fleetora-login-password" className="text-[11px] font-semibold text-[var(--text-muted)]">
                  Kata sandi
                </label>
                <button
                  type="button"
                  className="text-[10px] font-semibold text-[var(--accent)] hover:underline"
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
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }))
                }}
                onKeyDown={handleCapsLock}
                onKeyUp={handleCapsLock}
                onBlur={() => setCapsLock(false)}
                placeholder="••••••••"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  [fieldErrors.password ? 'fleetora-login-password-error' : null, capsLock ? 'fleetora-login-caps' : null]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                className={`h-11 rounded-[12px] bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] backdrop-blur-sm${fieldErrors.password ? ' fleetora-login-input-invalid' : ''}`}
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
              <div role="alert" className="fleetora-status-alert" style={{ color: 'var(--danger)' }}>
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" className="h-11 w-full rounded-[6px]" disabled={submitting}>
              {submitting ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <LogIn size={15} aria-hidden="true" />}
              {submitting ? 'Memproses…' : 'Masuk'}
            </Button>

            <p className="text-center text-[10px] leading-4 text-[var(--text-soft)]">
              Mode demo hanya menampilkan data contoh. Akun mengikuti Supabase Auth perusahaan.
            </p>

            <div className="flex items-center justify-between pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDemoBypass(true)
                  onDemoBypass()
                }}
              >
                Mode demo
              </Button>
              {onBack && (
                <Button type="button" variant="ghost" size="sm" onClick={onBack}>
                  <ArrowLeft size={13} aria-hidden="true" /> Beranda
                </Button>
              )}
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
}

import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, KeyRound, LoaderCircle, LogIn, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
    <div className="relative grid min-h-screen lg:grid-cols-[1.05fr_.95fr]" style={{ background: 'var(--frame-bg)' }}>
      <div className="relative h-52 overflow-hidden sm:h-64 lg:h-auto">
        <motion.img
          src="/landing-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          initial={prefersReducedMotion ? false : { scale: 1.06, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 1.4, ease: 'easeOut' }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, transparent 55%, rgba(17,18,17,.55) 100%)' }}
        />
        <div className="absolute bottom-5 left-6 right-6 hidden sm:block">
          <p className="font-heading text-xl font-semibold text-white" style={{ textShadow: '0 1px 14px rgba(17,18,17,.5)' }}>
            Monitoring Center
          </p>
          <p className="mt-1 text-xs text-white/85" style={{ textShadow: '0 1px 10px rgba(17,18,17,.5)' }}>
            Armada car carrier KMDI — ritase, leadtime, eco driving, tenko.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center p-4 sm:p-8">
        <motion.div
          className="w-full max-w-[400px]"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.5, delay: prefersReducedMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card className="w-full overflow-hidden">
            <CardHeader className="items-center pb-2 text-center">
              <img src="/logo-kline.png" alt="KMDI Logistics" className="h-10 w-auto" />
              <CardTitle className="mt-3 text-[16px]">Masuk ke Monitoring Center</CardTitle>
              <CardDescription>Gunakan akun perusahaan Anda untuk melanjutkan.</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6 pt-2">
              <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
                <div className="grid gap-1.5">
                  <label htmlFor="fleetora-login-email" className="text-[11px] font-semibold text-[var(--text-muted)]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-soft)]" aria-hidden="true" />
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
                      className={`pl-9${fieldErrors.email ? ' fleetora-login-input-invalid' : ''}`}
                    />
                  </div>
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
                  <div className="relative">
                    <KeyRound size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-soft)]" aria-hidden="true" />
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
                      className={`pl-9${fieldErrors.password ? ' fleetora-login-input-invalid' : ''}`}
                    />
                  </div>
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
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <LogIn size={15} aria-hidden="true" />}
                  {submitting ? 'Memproses…' : 'Masuk'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setDemoBypass(true)
                    onDemoBypass()
                  }}
                >
                  Lanjutkan tanpa login (mode demo)
                </Button>
                <p className="text-center text-[10px] leading-4 text-[var(--text-soft)]">
                  Mode demo hanya menampilkan data contoh, bukan data operasional.
                </p>
                <p className="text-center text-[10px] leading-4 text-[var(--text-soft)]">
                  Akun mengikuti Supabase Auth perusahaan (role owner/senior/staff/viewer di database).
                </p>
                {onBack && (
                  <Button type="button" variant="ghost" size="sm" className="w-full" onClick={onBack}>
                    <ArrowLeft size={13} aria-hidden="true" /> Kembali ke beranda
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

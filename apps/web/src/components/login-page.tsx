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

  const prefersReducedMotion = useReducedMotion()

  return (
    <div className="fleetora-login-glass relative grid min-h-screen place-items-center overflow-hidden p-4" style={{ colorScheme: 'dark' }}>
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
        style={{ background: 'linear-gradient(180deg, rgba(17,18,17,.38) 0%, rgba(17,18,17,.28) 45%, rgba(17,18,17,.58) 100%)' }}
      />
      <motion.div
        className="relative z-10 w-full max-w-[400px]"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.55, delay: prefersReducedMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
      >
      <Card className="overflow-hidden rounded-[28px] border-white/25 bg-white/10 text-white shadow-2xl backdrop-blur-xl">
        <CardHeader className="items-center pb-2 text-center">
          <img src="/logo-kline.png" alt="KMDI Logistics" className="h-10 w-auto" />
          <CardTitle className="mt-3 text-[16px] text-white">Masuk ke Monitoring Center</CardTitle>
          <CardDescription className="text-white/70">Gunakan akun perusahaan Anda untuk melanjutkan.</CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6 pt-2">
          <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
            <div className="grid gap-1.5">
              <label htmlFor="fleetora-login-email" className="text-[11px] font-semibold text-white/80">
                Email
              </label>
              <div className="relative">
                <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/60" aria-hidden="true" />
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
                  className={`border-white/25 bg-white/10 pl-9 text-white backdrop-blur-sm placeholder:text-white/45${fieldErrors.email ? ' fleetora-login-input-invalid' : ''}`}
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
                <label htmlFor="fleetora-login-password" className="text-[11px] font-semibold text-white/80">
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
                <KeyRound size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/60" aria-hidden="true" />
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
                  className={`border-white/25 bg-white/10 pl-9 text-white backdrop-blur-sm placeholder:text-white/45${fieldErrors.password ? ' fleetora-login-input-invalid' : ''}`}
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
              <div role="alert" className="fleetora-status-alert" style={{ background: 'rgba(255,255,255,.12)', borderColor: 'rgba(255,255,255,.25)', color: '#ffd9d0' }}>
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
            <p className="text-center text-[10px] leading-4 text-white/55">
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
  )
}

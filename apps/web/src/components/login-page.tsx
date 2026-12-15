import * as React from 'react'
import { KeyRound, LoaderCircle, LogIn, Mail } from 'lucide-react'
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

export function LoginPage({ onDemoBypass }: { onDemoBypass: () => void }) {
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase || submitting) return
    setSubmitting(true)
    setError(null)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSubmitting(false)
    if (signInError) {
      setError(
        signInError.message === 'Invalid login credentials'
          ? 'Email atau kata sandi salah. Periksa kembali akun Anda.'
          : signInError.message,
      )
    }
    // Sukses: onAuthStateChange di App akan menutup halaman login otomatis.
  }

  return (
    <div className="grid min-h-screen place-items-center p-4" style={{ background: 'var(--frame-bg)' }}>
      <Card className="w-full max-w-[400px] overflow-hidden">
        <CardHeader className="items-center pb-2 text-center">
          <img src="/logo-kline.png" alt="KMDI Logistics" className="h-10 w-auto" />
          <CardTitle className="mt-3 text-[16px]">Masuk ke Monitoring Center</CardTitle>
          <CardDescription>Gunakan akun perusahaan Anda untuk melanjutkan.</CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6 pt-2">
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-1.5">
              <label htmlFor="fleetora-login-email" className="text-[11px] font-semibold text-[var(--text-muted)]">
                Email
              </label>
              <div className="relative">
                <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-soft)]" aria-hidden="true" />
                <Input
                  id="fleetora-login-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@perusahaan.co.id"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="fleetora-login-password" className="text-[11px] font-semibold text-[var(--text-muted)]">
                Kata sandi
              </label>
              <div className="relative">
                <KeyRound size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-soft)]" aria-hidden="true" />
                <Input
                  id="fleetora-login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9"
                />
              </div>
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
              Akun mengikuti Supabase Auth perusahaan (role owner/senior/staff/viewer di database).
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

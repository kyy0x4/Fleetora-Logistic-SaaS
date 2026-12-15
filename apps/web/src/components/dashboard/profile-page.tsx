import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DriverAvatar } from '@/components/ui/driver-avatar'
import { Input } from '@/components/ui/input'
import { Reveal } from '@/components/ui/reveal'
import type { AlertLogTone } from '@/components/ui/alert-log'
import { supabase } from '@/lib/supabase'

type NotifyFn = (title: string, detail: string, tone?: AlertLogTone, target?: string) => void

type AuthUser = {
  id: string
  email?: string
  created_at?: string
  last_sign_in_at?: string
  app_metadata?: { provider?: string }
}

type ProfileForm = {
  full_name: string
  nickname: string
  jabatan: string
  departemen: string
  area: string
  phone: string
  bio: string
  avatar_url: string
}

const EMPTY_FORM: ProfileForm = {
  full_name: '',
  nickname: '',
  jabatan: '',
  departemen: '',
  area: '',
  phone: '',
  bio: '',
  avatar_url: '',
}

function formatDateTimeId(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta',
  })
}

function nowWib(): string {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }).format(new Date())
}

const PROFILE_FIELDS: { key: keyof ProfileForm; label: string; placeholder: string; autoComplete?: string }[] = [
  { key: 'full_name', label: 'Nama lengkap', placeholder: 'Nama sesuai KTP / data HR', autoComplete: 'name' },
  { key: 'nickname', label: 'Nama panggilan', placeholder: 'Dipakai di sapaan tim' },
  { key: 'jabatan', label: 'Jabatan', placeholder: 'Contoh: Staff Operasional' },
  { key: 'departemen', label: 'Departemen', placeholder: 'Contoh: Operasional' },
  { key: 'area', label: 'Area / pool', placeholder: 'Contoh: JBK' },
  { key: 'phone', label: 'Telepon / WhatsApp', placeholder: '08xxxxxxxxxx', autoComplete: 'tel' },
]

export function ProfilePage({
  onNotify,
  onLogout,
  onNavigate,
}: {
  onNotify?: NotifyFn
  onLogout?: () => void
  onNavigate?: (name: string) => void
}) {
  const [phase, setPhase] = React.useState<'loading' | 'demo' | 'real'>('loading')
  const [user, setUser] = React.useState<AuthUser | null>(null)
  const [role, setRole] = React.useState<string | null>(null)
  const [joinedAt, setJoinedAt] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<ProfileForm>(EMPTY_FORM)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [saveNote, setSaveNote] = React.useState<string | null>(null)
  const [saveError, setSaveError] = React.useState<string | null>(null)
  const [uploading, setUploading] = React.useState(false)
  const [uploadError, setUploadError] = React.useState<string | null>(null)
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [pwError, setPwError] = React.useState<string | null>(null)
  const [pwNote, setPwNote] = React.useState<string | null>(null)
  const [pwSaving, setPwSaving] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!supabase) {
        if (!cancelled) setPhase('demo')
        return
      }
      const { data: sessionData } = await supabase.auth.getSession()
      const sessionUser = sessionData.session?.user as AuthUser | undefined
      if (!sessionUser) {
        if (!cancelled) setPhase('demo')
        return
      }
      if (cancelled) return
      setUser(sessionUser)
      setPhase('real')
      const [profileRes, roleRes] = await Promise.all([
        supabase.from('user_profiles').select('*').eq('user_id', sessionUser.id).maybeSingle(),
        sessionUser.email
          ? supabase.from('app_user_roles').select('role').ilike('email', sessionUser.email).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ])
      if (cancelled) return
      if (profileRes.error) {
        setLoadError('Baris profil Anda belum terbaca dari database. Isi form di bawah, lalu Simpan untuk membuat profil.')
      } else if (profileRes.data) {
        const p = profileRes.data as Record<string, unknown>
        setForm({
          full_name: String(p.full_name ?? ''),
          nickname: String(p.nickname ?? ''),
          jabatan: String(p.jabatan ?? ''),
          departemen: String(p.departemen ?? ''),
          area: String(p.area ?? ''),
          phone: String(p.phone ?? ''),
          bio: String(p.bio ?? ''),
          avatar_url: String(p.avatar_url ?? ''),
        })
        setJoinedAt((p.created_at as string | undefined) ?? null)
      }
      setRole(((roleRes.data as { role?: string } | null)?.role ?? null) as string | null)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const displayName = form.full_name || form.nickname || user?.email?.split('@')[0] || 'Pengguna'
  const identityLine = [form.jabatan, form.departemen, form.area ? `Area ${form.area}` : null].filter(Boolean).join(' · ')

  const saveProfile = async (patch?: Partial<ProfileForm>) => {
    if (!supabase || !user) return false
    const next = { ...form, ...patch }
    setForm(next)
    setSaving(true)
    setSaveError(null)
    setSaveNote(null)
    const payload = {
      user_id: user.id,
      email: user.email ?? null,
      full_name: next.full_name.trim() || null,
      nickname: next.nickname.trim() || null,
      jabatan: next.jabatan.trim() || null,
      departemen: next.departemen.trim() || null,
      area: next.area.trim() || null,
      phone: next.phone.trim() || null,
      bio: next.bio.trim() || null,
      avatar_url: next.avatar_url.trim() || null,
      updated_at: new Date().toISOString(),
    }
    const { error } = await supabase.from('user_profiles').upsert(payload, { onConflict: 'user_id' })
    setSaving(false)
    if (error) {
      setSaveError(`Gagal menyimpan profil: ${error.message}`)
      return false
    }
    setSaveNote(`Tersimpan ${nowWib()} WIB. Nama dan foto di topbar mengikuti setelah halaman dimuat ulang.`)
    onNotify?.('Profil diperbarui', `Data diri ${displayName} sudah tersimpan.`, 'success', 'Profil')
    return true
  }

  const handleAvatarFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !supabase || !user) return
    setUploadError(null)
    if (!file.type.startsWith('image/')) {
      setUploadError('Berkas harus gambar (JPG, PNG, atau WebP).')
      return
    }
    if (file.size > 2_000_000) {
      setUploadError('Ukuran foto melebihi 2 MB. Kecilkan dulu, lalu unggah lagi.')
      return
    }
    const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
    setUploading(true)
    const path = `${user.id}/avatar_${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('user-avatars').upload(path, file, { contentType: file.type, upsert: false })
    if (error) {
      setUploading(false)
      setUploadError(`Gagal mengunggah foto: ${error.message}`)
      return
    }
    const url = supabase.storage.from('user-avatars').getPublicUrl(path).data.publicUrl
    setUploading(false)
    await saveProfile({ avatar_url: url })
  }

  const handlePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase || pwSaving) return
    setPwError(null)
    setPwNote(null)
    if (newPassword.length < 6) {
      setPwError('Kata sandi baru minimal 6 karakter.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwError('Konfirmasi tidak sama dengan kata sandi baru.')
      return
    }
    setPwSaving(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setPwSaving(false)
    if (error) {
      setPwError(
        /password should be/i.test(error.message)
          ? 'Kata sandi ditolak server. Gunakan minimal 6 karakter.'
          : `Gagal memperbarui kata sandi: ${error.message}`,
      )
      return
    }
    setNewPassword('')
    setConfirmPassword('')
    setPwNote(`Kata sandi diperbarui ${nowWib()} WIB. Sesi yang sedang aktif tetap masuk.`)
    onNotify?.('Kata sandi diperbarui', 'Login berikutnya memakai kata sandi baru.', 'success', 'Profil')
  }

  const logoutEverywhere = async () => {
    if (supabase) await supabase.auth.signOut({ scope: 'global' })
    onLogout?.()
  }

  if (phase === 'loading') {
    return (
      <div className="grid gap-4" role="status" aria-label="Memuat profil">
        <div className="fleetora-skeleton" style={{ height: 132 }} />
        <div className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
          <div className="fleetora-skeleton" style={{ height: 360 }} />
          <div className="fleetora-skeleton" style={{ height: 360 }} />
        </div>
      </div>
    )
  }

  if (phase === 'demo') {
    return (
      <div className="grid gap-4">
        <div>
          <p className="fleetora-login-kicker">Akun</p>
          <h1 className="fleetora-login-title" style={{ marginTop: 8 }}>Profil saya</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Mode demo aktif — belum ada sesi pengguna</CardTitle>
            <CardDescription>
              Anda masuk tanpa login untuk meninjau tampilan. Profil asli (nama, peran, foto) hanya muncul setelah
              masuk dengan akun perusahaan, karena datanya membaca sesi Supabase Auth Anda sendiri.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              onClick={() => onLogout?.()}
            >
              Keluar dari mode demo
            </Button>
            <Button variant="secondary" onClick={() => onNavigate?.('Dashboard')}>
              Kembali ke dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const facts: [string, string][] = [
    ['Email', user?.email ?? '—'],
    ['Peran', role ?? 'Belum ditetapkan — hubungi admin'],
    ['Bergabung', formatDateTimeId(joinedAt ?? user?.created_at)],
    ['Login terakhir', formatDateTimeId(user?.last_sign_in_at)],
    ['Penyedia', user?.app_metadata?.provider === 'email' ? 'Email perusahaan' : user?.app_metadata?.provider ?? 'Email'],
    ['ID pengguna', user ? `${user.id.slice(0, 8)}…${user.id.slice(-4)}` : '—'],
  ]

  return (
    <div className="grid gap-4">
      <div>
        <p className="fleetora-login-kicker">Akun</p>
        <h1 className="fleetora-login-title" style={{ marginTop: 8 }}>Profil saya</h1>
        <p className="fleetora-login-sub" style={{ maxWidth: '62ch' }}>
          Data diri dan foto di halaman ini dibaca dari baris profil Anda sendiri di database. Peran ditentukan admin
          dan tidak bisa diubah dari sini.
        </p>
      </div>

      {loadError && (
        <div className="fleetora-login-error" role="alert">
          <b>Profil belum ada.</b>
          <span>{loadError}</span>
        </div>
      )}

      <Reveal index={1}>
        <Card>
          <CardContent className="flex flex-wrap items-center gap-5 py-5">
            <DriverAvatar url={form.avatar_url || undefined} name={displayName} size={88} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-[24px] font-semibold leading-tight text-[var(--text-primary)]">{displayName}</h2>
                {role && <Badge variant="info">{role}</Badge>}
              </div>
              <p className="mt-1 truncate text-[12px] text-[var(--text-muted)]">{identityLine || 'Jabatan dan departemen belum diisi'}</p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-soft)]">{user?.email}</p>
            </div>
          </CardContent>
        </Card>
      </Reveal>

      <div className="grid items-start gap-4 xl:grid-cols-[1.15fr_.85fr]">
        <Reveal index={2}>
          <Card>
            <CardHeader>
              <CardTitle className="text-[15px]">Data diri</CardTitle>
              <CardDescription>Tersimpan ke profil yang sama dengan yang dipakai topbar dan daftar pengguna.</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  void saveProfile()
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {PROFILE_FIELDS.map((field) => (
                    <div key={field.key}>
                      <label htmlFor={`fleetora-profile-${field.key}`} className="fleetora-login-label mb-1.5 block">
                        {field.label}
                      </label>
                      <Input
                        id={`fleetora-profile-${field.key}`}
                        value={form[field.key]}
                        placeholder={field.placeholder}
                        autoComplete={field.autoComplete}
                        onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <label htmlFor="fleetora-profile-bio" className="fleetora-login-label mb-1.5 block">Bio singkat</label>
                  <textarea
                    id="fleetora-profile-bio"
                    value={form.bio}
                    placeholder="Satu-dua kalimat tentang peran Anda di operasional. Boleh dikosongkan."
                    rows={3}
                    className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[12px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-soft)] focus:ring-2 focus:ring-[var(--ring)]"
                    onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                  />
                </div>
                {saveError && (
                  <div className="fleetora-login-error" role="alert">
                    <b>Gagal menyimpan.</b>
                    <span>{saveError}</span>
                  </div>
                )}
                {saveNote && (
                  <p className="text-[11px] text-[var(--success-ink)]" role="status">{saveNote}</p>
                )}
                <div>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Menyimpan…' : 'Simpan perubahan'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </Reveal>

        <div className="grid gap-4">
          <Reveal index={3}>
            <Card>
              <CardHeader>
                <CardTitle className="text-[15px]">Foto profil</CardTitle>
                <CardDescription>Gambar JPG, PNG, atau WebP sampai 2 MB. Foto yang sama tampil di topbar.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="flex items-center gap-4">
                  <DriverAvatar url={form.avatar_url || undefined} name={displayName} size={64} />
                  <div className="min-w-0">
                    <p className="text-[11px] leading-5 text-[var(--text-muted)]">
                      {form.avatar_url ? 'Foto aktif dari bucket user-avatars.' : 'Belum ada foto. Inisial nama Anda yang tampil.'}
                    </p>
                    {uploadError && <p className="fleetora-login-fieldnote is-error" role="alert">{uploadError}</p>}
                  </div>
                </div>
                <div>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleAvatarFile} />
                  <Button type="button" variant="secondary" disabled={uploading} onClick={() => fileRef.current?.click()}>
                    {uploading ? 'Mengunggah foto…' : 'Unggah foto baru'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal index={4}>
            <Card>
              <CardHeader>
                <CardTitle className="text-[15px]">Ganti kata sandi</CardTitle>
                <CardDescription>Berlaku untuk login berikutnya. Sesi di perangkat ini tetap aktif.</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="grid gap-4" onSubmit={handlePassword}>
                  <div>
                    <label htmlFor="fleetora-profile-newpw" className="fleetora-login-label mb-1.5 block">Kata sandi baru</label>
                    <Input
                      id="fleetora-profile-newpw"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      placeholder="Minimal 6 karakter"
                      disabled={pwSaving}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="fleetora-profile-confirmpw" className="fleetora-login-label mb-1.5 block">Ulangi kata sandi baru</label>
                    <Input
                      id="fleetora-profile-confirmpw"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      placeholder="Ketik ulang kata sandi baru"
                      disabled={pwSaving}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  {pwError && <p className="fleetora-login-fieldnote is-error" role="alert">{pwError}</p>}
                  {pwNote && <p className="text-[11px] text-[var(--success-ink)]" role="status">{pwNote}</p>}
                  <div>
                    <Button type="submit" variant="secondary" disabled={pwSaving}>
                      {pwSaving ? 'Memperbarui…' : 'Perbarui kata sandi'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal index={5}>
            <Card>
              <CardHeader>
                <CardTitle className="text-[15px]">Sesi dan peran</CardTitle>
                <CardDescription>Fakta akun dari sesi yang sedang masuk.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <dl className="m-0">
                  {facts.map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-4 border-b border-[var(--border)] py-2.5 last:border-b-0">
                      <dt className="fleetora-login-label">{label}</dt>
                      <dd className="m-0 truncate text-right text-[12px] text-[var(--text-primary)]" title={value}>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => onLogout?.()}>
                    Keluar dari sesi ini
                  </Button>
                  <Button type="button" variant="danger" onClick={() => void logoutEverywhere()}>
                    Keluar dari semua perangkat
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </div>
    </div>
  )
}

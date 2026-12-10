import * as React from 'react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'

export type AlertLogTone = 'info' | 'success' | 'warning' | 'danger'

export type AlertLogItem = {
  id: string
  title: string
  detail: string
  time: string
  tone: AlertLogTone
  target?: string
}

export const defaultAlertLogs: AlertLogItem[] = [
  {
    id: 'ALT-01',
    title: 'TRP-2402 · Trip ditahan (Tenko)',
    detail: 'Rudi Hartono (B 4451 TX) berstatus Abnormal pada pemeriksaan Tenko.',
    time: '08:52 WIB',
    tone: 'danger',
    target: 'Dashboard Tenko',
  },
  {
    id: 'ALT-02',
    title: 'TRP-2398 · Terlambat 18 menit',
    detail: 'Andi Wijaya (B 2109 RF) melewati batas toleransi Gudang Utara.',
    time: '09:18 WIB',
    tone: 'danger',
    target: 'Ringkasan Trip',
  },
  {
    id: 'ALT-03',
    title: 'ECO-0912 · Pengereman mendadak',
    detail: 'Budi Santoso (B 9123 UT) turun dari 52 → 21 km/jam (estimasi).',
    time: '09:12 WIB',
    tone: 'warning',
    target: 'Eco Driving',
  },
  {
    id: 'ALT-04',
    title: 'TNK-0830 · Perhatian Tenko',
    detail: 'Agus Prasetyo (B 7822 KJ) memerlukan catatan supervisor.',
    time: '08:30 WIB',
    tone: 'info',
    target: 'Riwayat Tenko',
  },
]

export type ToastNotice = {
  id: number
  title: string
  detail: string
  tone: AlertLogTone
}

export function ToastNoticeBanner({
  toast,
  onDismiss,
}: {
  toast: ToastNotice | null
  onDismiss: () => void
}) {
  React.useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(onDismiss, 4200)
    return () => window.clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning' || toast.tone === 'danger'
        ? CircleAlert
        : Info

  return (
    <div className={`fleetora-toast is-${toast.tone}`} role="status" aria-live="polite">
      <span className="fleetora-toast-icon" aria-hidden="true">
        <Icon size={16} />
      </span>
      <div className="fleetora-toast-copy">
        <b>{toast.title}</b>
        <p>{toast.detail}</p>
      </div>
      <button
        type="button"
        className="fleetora-toast-close"
        aria-label="Tutup notifikasi"
        onClick={onDismiss}
      >
        <X size={14} />
      </button>
    </div>
  )
}

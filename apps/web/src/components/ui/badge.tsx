import * as React from 'react'
import { cn } from '@/lib/utils'

export function Badge({ className, variant = 'neutral', ...props }: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
}) {
  const variants = {
    success: 'fleetora-badge-success',
    warning: 'fleetora-badge-warning',
    danger: 'fleetora-badge-danger',
    info: 'fleetora-badge-info',
    neutral: 'fleetora-badge-neutral',
  }
  return <span className={cn('fleetora-badge inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-[10px] font-semibold', variants[variant], className)} {...props} />
}

import * as React from 'react'
import { CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

function parseIsoLocal(iso: string | undefined): Date | undefined {
  if (!iso) return undefined
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function toIsoLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatTanggal(date: Date): string {
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

interface DatePickerProps {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
}

export function DatePicker({ value, onChange, placeholder = 'Pilih tanggal', ariaLabel, className }: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selected = parseIsoLocal(value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          className={cn('fleetora-date-trigger', className)}
          aria-label={ariaLabel ?? placeholder}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span className={selected ? undefined : 'fleetora-soft'}>{selected ? formatTanggal(selected) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (date) {
              onChange(toIsoLocal(date))
              setOpen(false)
            }
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )
}

interface DateMonthPickerProps {
  /** ISO date mana pun di dalam bulan terpilih. */
  value?: string
  onChange: (startIso: string, endIso: string) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
}

/** Pilih bulan penuh (kalender mengembalikan rentang tgl 1–akhir bulan). */
export function DateMonthPicker({ value, onChange, placeholder = 'Pilih bulan', ariaLabel, className }: DateMonthPickerProps) {
  const [open, setOpen] = React.useState(false)
  const selected = parseIsoLocal(value)
  const label = selected
    ? selected.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
    : placeholder
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          className={cn('fleetora-date-trigger', className)}
          aria-label={ariaLabel ?? placeholder}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span className={selected ? undefined : 'fleetora-soft'}>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (!date) return
            const first = new Date(date.getFullYear(), date.getMonth(), 1)
            const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
            onChange(toIsoLocal(first), toIsoLocal(last))
            setOpen(false)
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )
}

interface DateRangePickerProps {
  start?: string
  end?: string
  onChange: (start: string, end: string) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
  numberOfMonths?: number
}

export function DateRangePicker({
  start,
  end,
  onChange,
  placeholder = 'Pilih rentang tanggal',
  ariaLabel,
  className,
  numberOfMonths = 1,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const from = parseIsoLocal(start)
  const to = parseIsoLocal(end)
  const label = from && to ? `${formatTanggal(from)} – ${formatTanggal(to)}` : from ? formatTanggal(from) : placeholder
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          className={cn('fleetora-date-trigger', className)}
          aria-label={ariaLabel ?? placeholder}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span className={from ? undefined : 'fleetora-soft'}>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          mode="range"
          selected={from ? { from, to } : undefined}
          onSelect={(range) => {
            if (range?.from && range?.to) {
              onChange(toIsoLocal(range.from), toIsoLocal(range.to))
              setOpen(false)
            } else if (range?.from) {
              onChange(toIsoLocal(range.from), toIsoLocal(range.from))
            }
          }}
          numberOfMonths={numberOfMonths}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )
}

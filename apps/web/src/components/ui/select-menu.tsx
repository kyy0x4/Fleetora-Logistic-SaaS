import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type SelectOption = {
  value: string
  label: string
  hint?: string
  disabled?: boolean
}

type SelectMenuProps = {
  value: string
  onChange: (value: string) => void
  options: (string | SelectOption)[]
  placeholder?: string
  /** Varian ukuran kini diteruskan ke SelectTrigger shadcn. */
  size?: 'sm' | 'md'
  ariaLabel: string
  className?: string
  triggerClassName?: string
}

/** Dropdown berbasis shadcn/ui Select (Radix) dengan API opsi {value,label,hint} lama. */
export function SelectMenu({
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  size = 'sm',
  ariaLabel,
  className,
  triggerClassName,
}: SelectMenuProps) {
  const normalized: SelectOption[] = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  return (
    <div className={cn('fleetora-select-root', className)}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={ariaLabel} size={size === 'md' ? 'default' : 'sm'} className={triggerClassName}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {normalized.map((option) => (
            <SelectItem key={option.value} value={option.value} textValue={option.label} disabled={option.disabled}>
              <span className="flex w-full items-center justify-between gap-4">
                <span className="truncate">{option.label}</span>
                {option.hint && <span className="shrink-0 text-[10px] text-[var(--text-soft)]">{option.hint}</span>}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

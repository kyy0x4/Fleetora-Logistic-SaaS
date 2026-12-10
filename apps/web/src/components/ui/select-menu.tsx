import * as React from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SelectOption = {
  value: string
  label: string
  hint?: string
}

type SelectMenuProps = {
  value: string
  onChange: (value: string) => void
  options: (string | SelectOption)[]
  placeholder?: string
  ariaLabel: string
  className?: string
  triggerClassName?: string
  size?: 'sm' | 'md'
}

export function SelectMenu({
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  ariaLabel,
  className,
  triggerClassName,
  size = 'sm',
}: SelectMenuProps) {
  const [open, setOpen] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)

  const normalizedOptions: SelectOption[] = React.useMemo(
    () =>
      options.map((option) =>
        typeof option === 'string' ? { value: option, label: option } : option,
      ),
    [options],
  )

  const selected = normalizedOptions.find((option) => option.value === value)

  React.useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn('fleetora-select-root', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'fleetora-select-trigger',
          size === 'md' ? 'is-md' : 'is-sm',
          open && 'is-open',
          triggerClassName,
        )}
      >
        <span className={cn('fleetora-select-value', !selected && 'is-placeholder')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={cn('fleetora-select-chevron', open && 'is-open')}
        />
      </button>

      {open && (
        <div className="fleetora-select-popover" role="listbox" aria-label={ariaLabel}>
          {normalizedOptions.map((option) => {
            const isSelected = option.value === value
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
                className={cn('fleetora-select-option', isSelected && 'is-selected')}
              >
                <span className="fleetora-select-option-dot" aria-hidden="true" />
                <span className="fleetora-select-option-copy">
                  <span>{option.label}</span>
                  {option.hint && <small>{option.hint}</small>}
                </span>
                {isSelected && <Check size={13} aria-hidden="true" className="fleetora-select-check" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

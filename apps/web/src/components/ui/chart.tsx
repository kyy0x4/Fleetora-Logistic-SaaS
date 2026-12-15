import * as React from 'react'
import { ResponsiveContainer, Tooltip } from 'recharts'
import { cn } from '@/lib/utils'

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode
    color?: string
  }
>

type ChartContextProps = {
  config: ChartConfig
}

const ChartContext = React.createContext<ChartContextProps>({ config: {} })

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) throw new Error('useChart must be used within a <ChartContainer />')
  return context
}

const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<'div'> & {
    config: ChartConfig
    children: React.ComponentProps<typeof ResponsiveContainer>['children']
  }
>(({ id, className, children, config, ...props }, ref) => {
  const uniqueId = React.useId()
  const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`

  const chartConfigVars = React.useMemo(() => {
    const vars: Record<string, string> = {}
    for (const [key, item] of Object.entries(config)) {
      if (item.color) vars[`--color-${key}`] = item.color
    }
    return vars as React.CSSProperties
  }, [config])

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        ref={ref}
        className={cn(
          'flex aspect-auto w-full justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-[var(--text-soft)] [&_.recharts-cartesian-grid_line]:stroke-[var(--border)] [&_.recharts-tooltip-cursor]:stroke-[var(--border)]',
          className,
        )}
        style={chartConfigVars}
        {...props}
      >
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
})
ChartContainer.displayName = 'Chart'

const ChartTooltip = Tooltip

type TooltipPayloadItem = {
  name?: string
  value?: number | string
  dataKey?: string | number
  color?: string
  payload?: Record<string, unknown>
}

function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  hideLabel = false,
  formatter,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: React.ReactNode
  className?: string
  hideLabel?: boolean
  formatter?: (value: number, name: string) => string
}) {
  const { config } = useChart()
  if (!active || !payload?.length) return null

  return (
    <div
      className={cn(
        'grid min-w-[9rem] gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2.5 text-[11px] text-[var(--text-muted)] shadow-[0_16px_36px_rgba(0,0,0,0.3)]',
        className,
      )}
    >
      {!hideLabel && label !== undefined && label !== '' && (
        <div className="font-heading text-[12px] font-semibold text-[var(--text-primary)]">{label}</div>
      )}
      <div className="grid gap-1">
        {payload.map((item, i) => {
          const key = String(item.dataKey ?? item.name ?? i)
          const cfg = config[key]
          const displayName = cfg?.label ?? item.name ?? key
          const color = cfg?.color ?? item.color
          const raw = typeof item.value === 'number' ? item.value : Number(item.value)
          const displayValue = formatter && Number.isFinite(raw) ? formatter(raw, key) : String(item.value ?? '—')
          return (
            <div key={`${key}-${i}`} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5">
                {color && <span className="size-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />}
                <span>{displayName}</span>
              </span>
              <span className="font-semibold tabular-nums text-[var(--text-primary)]">{displayValue}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { ChartContainer, ChartTooltip, ChartTooltipContent, useChart }

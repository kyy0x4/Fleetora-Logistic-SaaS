import * as React from 'react'
import { DayPicker } from 'react-day-picker'
import { id as idLocale } from 'react-day-picker/locale/id'
import { cn } from '@/lib/utils'

function Calendar({ className, classNames, ...props }: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      locale={idLocale}
      className={cn('fleetora-cal-root', className)}
      classNames={{
        root: 'fleetora-cal-root',
        months: 'fleetora-cal-months',
        month: 'fleetora-cal-month',
        month_caption: 'fleetora-cal-caption',
        caption_label: 'fleetora-cal-caption-label',
        month_grid: 'fleetora-cal-month_grid',
        nav: 'fleetora-cal-nav',
        button_previous: 'fleetora-cal-navbtn',
        button_next: 'fleetora-cal-navbtn',
        chevron: 'fleetora-cal-chevron',
        weekdays: 'fleetora-cal-weekdays',
        weekday: 'fleetora-cal-weekday',
        weeks: 'fleetora-cal-weeks',
        week: 'fleetora-cal-week',
        day: 'fleetora-cal-day',
        day_button: 'fleetora-cal-daybtn',
        dropdowns: 'fleetora-cal-dropdowns',
        dropdown_root: 'fleetora-cal-dropdown-root',
        dropdown: 'fleetora-cal-dropdown',
        months_dropdown: 'fleetora-cal-months-dropdown',
        years_dropdown: 'fleetora-cal-years-dropdown',
        footer: 'fleetora-cal-footer',
        ...classNames,
      }}
      {...props}
    />
  )
}

export { Calendar }

import { differenceInCalendarDays, format, isBefore, startOfDay } from 'date-fns'

/**
 * Format a date for the header bar.
 */
export function formatHeaderDate(date: Date): string {
  return format(date, 'EEEE, MMMM d')
}

/**
 * Format an estimated minutes label.
 */
export function formatMinutes(minutes: number | null): string {
  if (!minutes) {
    return '5 min'
  }
  return `${minutes} min`
}

/**
 * Format due status text for an item.
 */
export function formatDueStatus(dueDate: number): { label: string; overdue: boolean } {
  const today = startOfDay(new Date())
  const due = startOfDay(new Date(dueDate))

  if (isBefore(due, today)) {
    const days = differenceInCalendarDays(today, due)
    return { label: `Kechikkan ${days} kun`, overdue: true }
  }

  return { label: 'Bugun', overdue: false }
}

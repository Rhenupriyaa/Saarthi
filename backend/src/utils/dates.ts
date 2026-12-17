const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function getLocalTodayDateOnly(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function subtractDaysDateOnly(dateOnly: string, days: number): string {
  const date = parseDateOnly(dateOnly)
  date.setUTCDate(date.getUTCDate() - days)
  return formatDateOnly(date)
}

export function enumerateDateOnlyRange(
  startDate: string,
  endDate: string,
  limit = 366,
): string[] {
  if (startDate > endDate) return []
  const dates: string[] = []
  let current = startDate
  while (current <= endDate && dates.length < limit) {
    dates.push(current)
    const next = parseDateOnly(current)
    next.setUTCDate(next.getUTCDate() + 1)
    current = formatDateOnly(next)
  }
  return dates
}

export function dateRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart <= bEnd && bStart <= aEnd
}

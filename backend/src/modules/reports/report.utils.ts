import type { Prisma } from '@prisma/client'
import type { AuthenticatedUser } from '../../types/auth.js'
import { parseDateOnly } from '../../utils/dates.js'
import { buildStudentScopeWhere } from '../students/student.access.js'
import { TO_PRISMA_ENROLMENT } from '../students/student.constants.js'
import type { ApiEnrolmentStatus } from '../students/student.constants.js'

export interface ReportPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export function buildPagination(
  page: number,
  limit: number,
  total: number,
): ReportPagination {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1,
  }
}

export function buildDateFilter(
  from?: string,
  to?: string,
): Prisma.DateTimeFilter | undefined {
  if (!from && !to) return undefined
  const filter: Prisma.DateTimeFilter = {}
  if (from) filter.gte = parseDateOnly(from)
  if (to) filter.lte = parseDateOnly(to)
  return filter
}

export function parseAssignedClass(value: string): {
  className: string
  section?: string
} {
  const separator = value.indexOf('-')
  if (separator <= 0) return { className: value }
  return {
    className: value.slice(0, separator),
    section: value.slice(separator + 1),
  }
}

export function teacherMatchesClassFilters(
  assignedClasses: string[],
  className?: string,
  section?: string,
): boolean {
  if (!className && !section) return true
  return assignedClasses.some((entry) => {
    const parsed = parseAssignedClass(entry)
    if (className && parsed.className !== className) return false
    if (section && parsed.section !== section) return false
    return true
  })
}

export function buildReportStudentWhere(
  user: AuthenticatedUser,
  filters: {
    className?: string
    section?: string
    enrolmentStatus?: ApiEnrolmentStatus
  } = {},
): Prisma.StudentWhereInput {
  const conditions: Prisma.StudentWhereInput[] = [buildStudentScopeWhere(user)]
  if (filters.className) conditions.push({ className: filters.className })
  if (filters.section) conditions.push({ section: filters.section })
  if (filters.enrolmentStatus) {
    conditions.push({
      enrolmentStatus: TO_PRISMA_ENROLMENT[filters.enrolmentStatus],
    })
  }
  return { AND: conditions }
}

export type CsvColumn<T> = {
  header: string
  value: (row: T) => unknown
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  let text: string
  if (Array.isArray(value)) {
    text = value.join('; ')
  } else if (typeof value === 'object') {
    text = JSON.stringify(value)
  } else {
    text = String(value)
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function toCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const lines = [columns.map((column) => csvCell(column.header)).join(',')]
  for (const row of rows) {
    lines.push(columns.map((column) => csvCell(column.value(row))).join(','))
  }
  return lines.join('\n')
}

export function paginateItems<T>(
  items: T[],
  page: number,
  limit: number,
): { items: T[]; pagination: ReportPagination } {
  const total = items.length
  const start = (page - 1) * limit
  return {
    items: items.slice(start, start + limit),
    pagination: buildPagination(page, limit, total),
  }
}

export function roundRate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null
  return Math.round((numerator / denominator) * 10_000) / 100
}

export function countBy<T>(
  items: T[],
  keyFn: (item: T) => string,
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const item of items) {
    const key = keyFn(item)
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

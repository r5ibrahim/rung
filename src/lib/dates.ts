import type { SheetDate } from './types'

const EASTERN = 'America/New_York'
const DAY_MS = 86_400_000
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH =
  '\\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?'

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/
const ISO_DAY = /\b(\d{4})-(\d{1,2})-(\d{1,2})/
const SLASH_DAY = /\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/
const MONTH_DAY_YEAR = new RegExp(`${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, 'i')
const DAY_MONTH_YEAR = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH},?\\s+(\\d{4})\\b`, 'i')
const MONTH_YEAR = new RegExp(`${MONTH},?\\s+(\\d{4})\\b`, 'i')
const MONTH_DAY = new RegExp(`${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i')
const ANY_MONTH = new RegExp(MONTH, 'gi')
const DAYS_AGO = /\b(\d+)(\+)?\s+days?\s+ago\b/i
const CLOCK = /\b(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?\.?m?\b/i
const HOUR_ONLY = /\b(\d{1,2})\s*([ap])\.?m\b/i

const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
})

function easternAsUtc(date: Date): number {
  const parts: Record<string, number> = {}
  for (const { type, value } of partsFormat.formatToParts(date)) parts[type] = Number(value)
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
}

/** Turns an Eastern wall-clock time into an instant, whichever side of daylight saving it is on. */
function fromEastern(year: number, month: number, day: number, hour: number, minute: number): Date {
  const wall = Date.UTC(year, month, day, hour, minute)
  let instant = wall
  for (let i = 0; i < 2; i++) instant += wall - easternAsUtc(new Date(instant))
  return new Date(instant)
}

function monthIndex(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase())
}

function parseClock(text: string): { hour: number; minute: number } | null {
  const clock = text.match(CLOCK)
  const hourOnly = clock ? null : text.match(HOUR_ONLY)
  if (!clock && !hourOnly) return null

  let hour = Number(clock ? clock[1] : hourOnly![1])
  const minute = clock ? Number(clock[2]) : 0
  const half = (clock ? clock[3] : hourOnly![2])?.toLowerCase()
  if (half === 'p' && hour < 12) hour += 12
  if (half === 'a' && hour === 12) hour = 0
  return hour < 24 && minute < 60 ? { hour, minute } : null
}

function findDay(text: string, now: Date): [year: number, month: number, day: number] | null {
  let match = text.match(ISO_DAY)
  if (match) return [Number(match[1]), Number(match[2]) - 1, Number(match[3])]

  match = text.match(SLASH_DAY)
  if (match) {
    const [first, second, yearText] = [Number(match[1]), Number(match[2]), match[3]]
    const year = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText)
    return first > 12 ? [year, second - 1, first] : [year, first - 1, second]
  }

  match = text.match(MONTH_DAY_YEAR)
  if (match) return [Number(match[3]), monthIndex(match[1]), Number(match[2])]

  match = text.match(DAY_MONTH_YEAR)
  if (match) return [Number(match[3]), monthIndex(match[2]), Number(match[1])]

  if (MONTH_YEAR.test(text)) return null

  match = text.match(MONTH_DAY)
  if (match) {
    // No year given: take whichever year puts the date closest to today.
    const month = monthIndex(match[1])
    const day = Number(match[2])
    const thisYear = now.getFullYear()
    const distance = (year: number): number => Math.abs(Date.UTC(year, month, day) - now.getTime())
    const year = [thisYear - 1, thisYear, thisYear + 1].reduce((a, b) => (distance(b) < distance(a) ? b : a))
    return [year, month, day]
  }
  return null
}

interface ParseOptions {
  /** Deadlines given as a bare day run to the end of that day. */
  endOfDay?: boolean
  now?: Date
}

export function parseSheetDate(raw: string, options: ParseOptions = {}): SheetDate | null {
  const text = raw.trim()
  if (!text) return null
  if (ISO_INSTANT.test(text)) return { date: new Date(text), precision: 'time' }

  const day = findDay(text, options.now ?? new Date())
  if (day) {
    const [year, month, date] = day
    if (month < 0 || month > 11 || date < 1 || date > 31) return null
    const clock = parseClock(text.replace(ISO_DAY, ' ').replace('T', ' '))
    if (clock) return { date: fromEastern(year, month, date, clock.hour, clock.minute), precision: 'time' }
    const [hour, minute] = options.endOfDay ? [23, 59] : [0, 0]
    return { date: fromEastern(year, month, date, hour, minute), precision: 'day' }
  }

  const monthYear = text.match(MONTH_YEAR)
  if (monthYear) {
    return { date: fromEastern(Number(monthYear[2]), monthIndex(monthYear[1]), 1, 0, 0), precision: 'month' }
  }
  return null
}

/** Reads a posted date, including "Posted 24 Days Ago" counted back from the day the row was added. */
export function parsePosted(raw: string, added: SheetDate | null, now: Date): SheetDate | null {
  const ago = raw.match(DAYS_AGO)
  if (!ago) return parseSheetDate(raw, { now })
  if (!added) return null
  return { date: addDays(added.date, -Number(ago[1])), precision: ago[2] ? 'month' : 'day' }
}

/** The earliest opening among windows separated by semicolons. Asides in brackets are often about past years. */
export function parseWindowStart(raw: string, now: Date): SheetDate | null {
  const starts = raw
    .replace(/\([^)]*\)/g, ' ')
    .split(';')
    .map((window) => firstMonth(window, now))
    .filter((start) => start !== null)
  if (starts.length === 0) return null
  return starts.reduce((earliest, start) => (start.date < earliest.date ? start : earliest))
}

/**
 * The first month of an opening window such as "January - February 2027" or
 * "November - January 2027". With no year at all, the next time that month comes round.
 */
function firstMonth(raw: string, now: Date): SheetDate | null {
  const months = [...raw.matchAll(ANY_MONTH)]
  if (months.length === 0) return null
  const start = monthIndex(months[0][1])
  const yearMatch = [...raw.matchAll(/\b20\d{2}\b/g)].find((match) => match.index > months[0].index)

  let year: number
  if (yearMatch) {
    const lastBeforeYear = months.filter((match) => match.index < yearMatch.index).at(-1)!
    year = Number(yearMatch[0]) - (monthIndex(lastBeforeYear[1]) < start ? 1 : 0)
  } else {
    year = now.getFullYear() + (start < now.getMonth() ? 1 : 0)
  }
  return { date: fromEastern(year, start, 1, 0, 0), precision: 'month' }
}

/** Whole calendar days from now to the date, both read in Eastern time. */
export function daysUntil(date: Date, now: Date): number {
  return Math.floor(easternAsUtc(date) / DAY_MS) - Math.floor(easternAsUtc(now) / DAY_MS)
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS)
}

function format(options: Intl.DateTimeFormatOptions): (date: Date) => string {
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: EASTERN, ...options })
  return (date) => formatter.format(date)
}

export const formatDay = format({ month: 'short', day: 'numeric' })
export const formatFullDay = format({ month: 'long', day: 'numeric', year: 'numeric' })
export const formatDayYear = format({ month: 'short', day: 'numeric', year: 'numeric' })
export const formatMonth = format({ month: 'long', year: 'numeric' })
export const formatTime = format({ hour: 'numeric', minute: '2-digit' })

export function formatAgo(date: Date, now: Date): string {
  const days = -daysUntil(date, now)
  if (days < 0) return formatDay(date)
  if (days === 0) return 'today'
  if (days < 14) return `${days}d ago`
  return formatDay(date)
}

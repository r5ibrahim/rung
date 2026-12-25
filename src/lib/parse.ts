import { parsePosted, parseSheetDate, parseWindowStart } from './dates'
import type { Category, Role, Section, SheetDate } from './types'

/** Open Now columns in sheet order. */
const COLUMNS = [
  ['company', 'company'],
  ['title', 'role'],
  ['subTrack', 'sub-track'],
  ['location', 'location / remote'],
  ['yearLevel', 'year level'],
  ['term', 'term'],
  ['posted', 'posted date & time (est)'],
  ['deadline', 'application deadline'],
  ['compensation', 'compensation'],
  ['source', 'source'],
  ['apply', 'apply link'],
  ['added', 'date added (est)'],
  ['status', 'status'],
  ['notes', 'notes'],
] as const

/** Columns only the Upcoming & Expected section has. The rest share a name's ending with the ones above. */
const UPCOMING_COLUMNS = [
  ['expected', 'expected open window'],
  ['lastOpened', "last year's open date"],
  ['careers', 'careers / program link'],
] as const

type Field = (typeof COLUMNS | typeof UPCOMING_COLUMNS)[number][0]
type ColumnMap = Record<Field, number>

const NOT_LISTED =
  /^(?:[-–—.?]+|n\/?a|none|null|tbd|tba|unknown|unlisted|not\s+(?:listed|disclosed|specified|stated|provided|posted|available|found|yet\s+\w+)\.?)$/i
const DIVIDER = /upcoming\s*(?:&|and|\/)\s*expected/i
const REMOTE = /\bremote\b/i
const NOT_REMOTE = /\b(?:not|no|non)[-\s]+remote\b/i
const ROLLING = /\b(?:rolling|until filled)\b/i
const CANADA =
  /\b(?:canada|canadian|toronto|vancouver|montr[eé]al|ottawa|waterloo|kitchener|calgary|edmonton|winnipeg|halifax|mississauga|markham|brampton|qu[eé]bec|ontario|british columbia|alberta|manitoba|saskatchewan|nova scotia)\b/i
const CANADA_PROVINCE = /,\s*(?:ON|BC|QC|AB|MB|SK|NS|NB|NL|PE)\b/
const CITIES: [name: string, pattern: RegExp][] = [
  ['Toronto', /\btoronto\b/i],
  ['Vancouver', /\b(?:vancouver|burnaby|richmond, bc)\b/i],
  ['Montréal', /\bmontr[eé]al\b/i],
  ['Ottawa', /\b(?:ottawa|kanata)\b/i],
  ['Waterloo', /\b(?:waterloo|kitchener)\b/i],
  ['Markham', /\bmarkham\b/i],
  ['Mississauga', /\bmississauga\b/i],
  ['Calgary', /\bcalgary\b/i],
  ['Edmonton', /\bedmonton\b/i],
]
const FIRST_YEAR_PRIORITY = /first[-\s]?year\s+priority/i
const CLOSED = /\b(?:closed|expired|filled|inactive|no longer)\b/i
const SEASON = /\b(winter|spring|summer|fall|autumn)\b(?:\s*'?(\d{4}|\d{2}))?/gi

export class SheetFormatError extends Error {}

function clean(value: string | undefined): string {
  const text = (value ?? '').replace(/\u00A0/g, ' ').trim()
  return NOT_LISTED.test(text) ? '' : text
}

function normalise(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/’/g, "'").trim().toLowerCase()
}

/**
 * Finds the header row's columns. GViz folds the "OPEN NOW" title into the header below it
 * ("OPEN NOW Company"), so headers match on their ending. Headers it blanked fall back to
 * their place in the sheet.
 */
function readHeader(row: string[]): ColumnMap | null {
  const cells = row.map(normalise)
  const endsWith = (name: string): number => cells.findIndex((cell) => cell === name || cell.endsWith(` ${name}`))
  if (endsWith('company') === -1 || endsWith('role') === -1) return null
  if (COLUMNS.filter(([, name]) => endsWith(name) !== -1).length < 4) return null

  const map = {} as ColumnMap
  for (const [field, name] of UPCOMING_COLUMNS) map[field] = endsWith(name)
  const isUpcomingLayout = map.expected !== -1
  COLUMNS.forEach(([field, name], position) => {
    const found = endsWith(name)
    map[field] = found === -1 && !cells[position] && !isUpcomingLayout ? position : found
  })
  return map
}

function toUrl(value: string): string | null {
  const match = value.match(/https?:\/\/[^\s<>"')\]]+/i)
  const candidate = match?.[0] ?? (/^[\w-]+(?:\.[\w-]+)+(?:\/\S*)?$/.test(value) ? `https://${value}` : null)
  return candidate && URL.canParse(candidate) ? candidate : null
}

const SEASON_ORDER = ['Winter', 'Spring', 'Summer', 'Fall']
const TERM_START = /\b(jan(?:uary)?|may|sep(?:t(?:ember)?)?)\b/gi
const TERM_BY_MONTH: Record<string, string> = { jan: 'Winter', may: 'Summer', sep: 'Fall' }
export const OTHER_TERM = 'Other'

function seasonsByStartMonth(raw: string, year: string): string[] {
  return [...raw.matchAll(TERM_START)].map(([month]) => `${TERM_BY_MONTH[month.slice(0, 3).toLowerCase()]} ${year}`)
}

/**
 * Boils free-text terms down to ones that can be filtered: "Summer/Fall 2027" gives both terms,
 * "May 2027 (16 months)" is Summer 2027, and "2027 (Co-op)" is only "2027, term not listed".
 */
export function splitTerms(raw: string): string[] {
  const matches = [...raw.matchAll(SEASON)]
  const firstYear = raw.match(/\b20\d{2}\b/)?.[0] ?? ''
  if (matches.length === 0) {
    if (!raw) return []
    if (!firstYear) return [OTHER_TERM]
    const starts = seasonsByStartMonth(raw, firstYear)
    return starts.length > 0 ? [...new Set(starts)] : [`${firstYear}, term not listed`]
  }
  let year = firstYear
  const terms = matches.reverse().map(([, season, ownYear]) => {
    if (ownYear) year = ownYear.length === 2 ? `20${ownYear}` : ownYear
    const name = season[0].toUpperCase() + season.slice(1).toLowerCase()
    return `${name === 'Autumn' ? 'Fall' : name} ${year}`.trim()
  })
  return [...new Set(terms.reverse())]
}

/** Orders terms by when they start, with the vague ones last. */
export function compareTerms(a: string, b: string): number {
  const rank = (term: string): number => {
    const [season, year] = term.split(' ')
    const index = SEASON_ORDER.indexOf(season)
    return index === -1 || !year ? Infinity : Number(year) * 10 + index
  }
  const [first, second] = [rank(a), rank(b)]
  return first === second ? a.localeCompare(b) : first - second
}

function readPlaces(location: string, isRemote: boolean): string[] {
  const isCanada = CANADA.test(location) || CANADA_PROVINCE.test(location)
  const cities = CITIES.filter(([, pattern]) => pattern.test(location)).map(([name]) => name)
  return [...(isRemote ? ['Remote'] : []), ...(isCanada ? ['Canada'] : []), ...cities]
}

/** "Rolling offers from Feb 2027" names a month but isn't a closing date. */
function readDeadline(raw: string, now: Date): SheetDate | null {
  const parsed = parseSheetDate(raw, { now, endOfDay: true })
  return parsed?.precision === 'month' && ROLLING.test(raw) ? null : parsed
}

function readRole(row: string[], columns: ColumnMap, section: Section, category: Category, now: Date): Role | null {
  const get = (field: Field): string => clean(row[columns[field]])
  const company = get('company')
  const title = get('title')
  if (!company || !title) return null

  const location = get('location')
  const yearLevel = get('yearLevel')
  const term = get('term')
  const source = get('source')
  const postedRaw = get('posted')
  const expectedRaw = section === 'upcoming' ? get('expected') : ''
  const deadlineRaw = expectedRaw || get('deadline')
  const addedRaw = get('added')
  const added = parseSheetDate(addedRaw, { now })
  const isRemote = REMOTE.test(location) && !NOT_REMOTE.test(location)

  return {
    id: [company, title, location, term].map(normalise).join('|'),
    section,
    categories: [category],
    company,
    title,
    subTrack: get('subTrack'),
    location,
    yearLevel,
    term,
    terms: splitTerms(term),
    postedRaw,
    posted: parsePosted(postedRaw, added, now),
    deadlineRaw,
    deadline: section === 'upcoming' ? parseWindowStart(deadlineRaw, now) : readDeadline(deadlineRaw, now),
    lastOpened: get('lastOpened'),
    compensation: get('compensation'),
    source,
    sourceUrl: toUrl(source),
    applyUrl: toUrl(get('apply') || get('careers')),
    addedRaw,
    added,
    status: get('status'),
    notes: get('notes'),
    isRemote,
    places: readPlaces(location, isRemote),
    isFirstYear: FIRST_YEAR_PRIORITY.test(yearLevel),
  }
}

export function parseTab(rows: string[][], category: Category, now: Date): Role[] {
  const roles: Role[] = []
  let columns: ColumnMap | null = null
  let section: Section = 'open'

  for (const row of rows) {
    const filled = row.filter((cell) => cell.trim())
    if (filled.length === 0) continue

    // A header row can carry the divider text too, so read the section before the header.
    const header = readHeader(row)
    if (DIVIDER.test(filled[0]) && (header || filled.length <= 2)) section = 'upcoming'
    if (header) {
      columns = header
      continue
    }
    if (!columns) continue
    const role = readRole(row, columns, section, category, now)
    if (role) roles.push(role)
  }

  if (!columns) throw new SheetFormatError(`${category} has no Company and Role header row`)
  return roles
}

/** Merges a role listed under several tabs into one, and keeps look-alikes with different links apart. */
export function mergeRoles(roles: Role[]): Role[] {
  const merged = new Map<string, Role>()
  const keyByPosting = new Map<string, string>()
  for (const role of roles) {
    // The same posting can be written up twice with its location or term worded differently.
    const posting = [role.section, normalise(role.company), normalise(role.title), role.applyUrl].join('|')
    let key = (role.section === 'open' && role.applyUrl && keyByPosting.get(posting)) || `${role.section}|${role.id}`
    let existing = merged.get(key)
    let id = role.id
    if (existing?.applyUrl && role.applyUrl && existing.applyUrl !== role.applyUrl) {
      id = `${role.id}|${role.applyUrl}`
      key = `${role.section}|${id}`
      existing = merged.get(key)
    }
    if (existing) {
      const categories = [...new Set([...existing.categories, ...role.categories])]
      merged.set(key, { ...existing, applyUrl: existing.applyUrl ?? role.applyUrl, categories })
    } else {
      merged.set(key, { ...role, id })
    }
    if (!keyByPosting.has(posting)) keyByPosting.set(posting, key)
  }
  return [...merged.values()]
}

const TIME_ONLY = /^\s*\d{1,2}(?::\d{2}){1,2}\s*(?:[ap]\.?m\.?)?\s*(?:E[SD]?T)?\s*$/i

/** The newest timestamp in the Run Log, whatever order the log is kept in. */
export function parseLastRun(rows: string[][], now: Date): SheetDate | null {
  let latest: SheetDate | null = null
  for (const row of rows) {
    const index = row.findIndex((cell) => parseSheetDate(cell, { now }))
    if (index === -1) continue
    const next = row[index + 1] ?? ''
    const stamp = parseSheetDate(TIME_ONLY.test(next) ? `${row[index]} ${next}` : row[index], { now })
    if (!stamp || stamp.precision === 'month' || stamp.date.getTime() > now.getTime() + 86_400_000) continue
    if (!latest || stamp.date > latest.date) latest = stamp
  }
  return latest
}

export function isClosed(role: Role, now: Date): boolean {
  if (CLOSED.test(role.status)) return true
  return role.section === 'open' && role.deadline?.precision !== 'month' && !!role.deadline && role.deadline.date < now
}

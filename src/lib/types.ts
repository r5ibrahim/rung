export const CATEGORIES = [
  { name: 'SWE', gid: '1252983963' },
  { name: 'Cybersecurity', gid: '186223970' },
  { name: 'Consulting', gid: '106210938' },
  { name: 'AI & Data', gid: '1162624546' },
  { name: 'Product', gid: '327756496' },
  { name: 'Finance & Quant', gid: '869814032' },
  { name: 'Hardware & Embedded', gid: '1709534599' },
] as const

export const RUN_LOG_GID = '1204533091'
export const DEFAULT_SHEET_ID = '14Bi1NUO8jxyCFv-6jsTsH8cs5IilMSwjKv7U8f0fzcw'

export type Category = (typeof CATEGORIES)[number]['name']
export type Section = 'open' | 'upcoming'

export interface SheetDate {
  date: Date
  /** How exact the cell was: "Jan 2027" is only a month, so it never counts as urgent. */
  precision: 'time' | 'day' | 'month'
}

export interface Role {
  id: string
  section: Section
  categories: Category[]
  company: string
  title: string
  subTrack: string
  location: string
  yearLevel: string
  term: string
  terms: string[]
  postedRaw: string
  posted: SheetDate | null
  /** The closing date for open roles, the expected opening window for upcoming ones. */
  deadlineRaw: string
  deadline: SheetDate | null
  /** When last year's posting went up. Upcoming roles only. */
  lastOpened: string
  compensation: string
  source: string
  sourceUrl: string | null
  /** The posting for open roles, the careers page for upcoming ones. */
  applyUrl: string | null
  addedRaw: string
  added: SheetDate | null
  status: string
  notes: string
  isRemote: boolean
  /** Remote, Canada and any major cities named in the location. */
  places: string[]
  isFirstYear: boolean
}

export interface RadarData {
  roles: Role[]
  lastRun: SheetDate | null
  failedTabs: Category[]
  fetchedAt: Date
}

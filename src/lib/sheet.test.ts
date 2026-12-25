import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseCsv } from './csv'
import { daysUntil, parsePosted, parseSheetDate, parseWindowStart } from './dates'
import { NO_FILTERS, groupLabel, isUrgent, matches, sortRoles } from './filter'
import { isClosed, mergeRoles, parseLastRun, parseTab, splitTerms } from './parse'
import { sampleRadar } from './sample'
import { SheetError, loadRadar, readSheetId } from './sheet'

const now = new Date('2026-12-25T17:00:00Z')
const names =
  'Company,Role,Sub-Track,Location / Remote,Year Level,Term,Posted Date & Time (EST),Application Deadline,Compensation,Source,Apply Link,Date Added (EST),Status,Notes'
const plain = `OPEN NOW,,,,,,,,,,,,,\n${names}\n`
const merged = `"OPEN NOW Company",${names.slice('Company,'.length)}\n`
const body = `Acme,SWE Intern,Backend,"Toronto, ON (Remote)",First-Year Priority,Summer/Fall 2027,2026-12-24 14:05,12/30/2026,Not listed,LinkedIn,https://acme.test/a,2026-12-24,Open,"Line one
Line ""two"", end"
Beta,Data Intern,,"San Jose, CA",All Undergrad Years,Summer 2027,"Dec 1, 2026 9:00 AM EST",Rolling,$40/hr,beta.com/jobs,Apply here,,Open,
UPCOMING & EXPECTED,,,,,,,,,,,,,
Gamma,Intern,,Remote,,Summer 2027,,Expected January 2027,,,,,Expected,
`

describe('parsing', () => {
  it.each([['plain rows', plain], ['a header merged by GViz', merged]])('reads both sections from %s', (_, head) => {
    const roles = parseTab(parseCsv(head + body), 'SWE', now)
    expect(roles.map((role) => [role.company, role.section])).toEqual([
      ['Acme', 'open'],
      ['Beta', 'open'],
      ['Gamma', 'upcoming'],
    ])
    const [acme, beta, gamma] = roles
    expect(acme.notes).toBe('Line one\nLine "two", end')
    expect(acme).toMatchObject({ isRemote: true, places: ['Remote', 'Canada', 'Toronto'], isFirstYear: true, compensation: '' })
    expect(acme.terms).toEqual(['Summer 2027', 'Fall 2027'])
    expect(acme.posted?.date.toISOString()).toBe('2026-12-24T19:05:00.000Z')
    expect(isUrgent(acme, now)).toBe(true)
    expect(beta).toMatchObject({ places: [], deadline: null, deadlineRaw: 'Rolling', applyUrl: null })
    expect(beta.sourceUrl).toBe('https://beta.com/jobs')
    expect(gamma.deadline?.precision).toBe('month')
    expect(isUrgent(gamma, now)).toBe(false)
  })

  it('handles a repeated header after the divider, and a header GViz blanked', () => {
    const repeated = body.replace('Gamma', `${names}\nGamma`)
    expect(parseTab(parseCsv(plain + repeated), 'SWE', now)[2]).toMatchObject({ company: 'Gamma', section: 'upcoming' })
    const blanked = plain.replace('Application Deadline', '')
    expect(parseTab(parseCsv(blanked + body), 'SWE', now)[0].deadlineRaw).toBe('12/30/2026')
  })

  it('reads the separate columns of the upcoming section', () => {
    const upcoming = `UPCOMING & EXPECTED (NOT OPEN YET),,,,,,,,,,,,,
Company,Program / Role,Sub-Track,Location / Remote,Year Level,Target Term,Expected Open Window,Last Year's Open Date,Careers / Program Link,Watch Status,Notes,,,
Delta,Explore Intern,Data,"Vancouver, BC",First-Year Priority,Summer 2027,January – February 2027,"Jan 16, 2026",https://delta.test/careers,Watching,Two waves,,,`
    const roles = parseTab(parseCsv(merged + upcoming), 'SWE', now)
    expect(roles).toHaveLength(1)
    expect(roles[0]).toMatchObject({
      section: 'upcoming',
      term: 'Summer 2027',
      deadlineRaw: 'January – February 2027',
      lastOpened: 'Jan 16, 2026',
      applyUrl: 'https://delta.test/careers',
      status: 'Watching',
      notes: 'Two waves',
      postedRaw: '',
      compensation: '',
    })
  })

  it('does not treat rolling offers as a deadline', () => {
    const rows = parseCsv(plain + body.replace('Rolling', 'Rolling offers from Feb 2027'))
    expect(parseTab(rows, 'SWE', now)[1]).toMatchObject({ deadline: null, deadlineRaw: 'Rolling offers from Feb 2027' })
  })

  it('rejects a tab with no header', () => {
    expect(() => parseTab([['hello', 'world']], 'SWE', now)).toThrow(/Company and Role/)
  })

  it('merges the same role across tabs but keeps different links apart', () => {
    const [acme] = parseTab(parseCsv(plain + body), 'SWE', now)
    const other = { ...acme, applyUrl: 'https://acme.test/b' }
    const roles = mergeRoles([acme, { ...acme, categories: ['Product'] }, other])
    expect(roles.map((role) => role.categories)).toEqual([['SWE', 'Product'], ['SWE']])
    expect(new Set(roles.map((role) => role.id)).size).toBe(2)
  })

  it('finds the newest run in any order, with split date and time columns', () => {
    const rows = [['Date', 'Time', 'Added'], ['2026-12-23', '09:00', '4'], ['2026-12-25', '8:30 AM', '2'], ['2026-12-24', '09:00', '1']]
    expect(parseLastRun(rows, now)?.date.toISOString()).toBe('2026-12-25T13:30:00.000Z')
    expect(parseLastRun([], now)).toBeNull()
  })
})

describe('dates', () => {
  it.each([
    ['2027-01-15', '2027-01-16T04:59:00.000Z', 'day'],
    ['Jan 15, 2027', '2027-01-16T04:59:00.000Z', 'day'],
    ['15 January 2027', '2027-01-16T04:59:00.000Z', 'day'],
    ['January 15', '2027-01-16T04:59:00.000Z', 'day'],
    ['7/4/2027 5:00 PM', '2027-07-04T21:00:00.000Z', 'time'],
    ['Early March 2027', '2027-03-01T05:00:00.000Z', 'month'],
  ])('reads %s', (raw, iso, precision) => {
    const parsed = parseSheetDate(raw, { now, endOfDay: true })
    expect([parsed?.date.toISOString(), parsed?.precision]).toEqual([iso, precision])
  })
  it('ignores text without a date', () => {
    for (const raw of ['Rolling', 'ASAP', '', 'Until filled', 'may vary']) expect(parseSheetDate(raw, { now })).toBeNull()
  })
  it.each([
    ['January - February 2027', '2027-01'],
    ['January – February 2027 (Summer 2027) & May 2027 (Fall 2027)', '2027-01'],
    ['December 2026 - February 2027 (third-party estimate)', '2026-12'],
    ['November - January 2027', '2026-11'],
    ['August – October 2027 (Summer 2028); Jan–Feb 2027 (Fall 2027)', '2027-01'],
    ['Historical window: January - March and August - October', '2027-01'],
  ])('finds when "%s" starts', (raw, month) => {
    expect(parseWindowStart(raw, now)?.date.toISOString().slice(0, 7)).toBe(month)
  })
  it('ignores past years mentioned in brackets', () => {
    expect(parseWindowStart('Not publicly recorded (one was listed in late September 2025)', now)).toBeNull()
  })
  it('counts "days ago" back from the day the row was added', () => {
    const added = parseSheetDate('2026-12-24', { now })
    expect(parsePosted('Posted 24 Days Ago', added, now)?.date.toISOString()).toBe('2026-11-30T05:00:00.000Z')
    expect(parsePosted('Posted 30+ Days Ago', added, now)?.precision).toBe('month')
  })
  it('counts calendar days in Eastern time', () => {
    expect(daysUntil(new Date('2026-12-26T04:59:00Z'), now)).toBe(0)
    expect(daysUntil(new Date('2026-12-26T05:00:00Z'), now)).toBe(1)
  })
  it('splits terms', () => {
    expect(splitTerms('Summer 2027')).toEqual(['Summer 2027'])
    expect(splitTerms('Summer 2027 / 2027')).toEqual(['Summer 2027'])
    expect(splitTerms('May 2027 (16 months)')).toEqual(['Summer 2027'])
    expect(splitTerms('Year-round from 2027 (full-time summer)')).toEqual(['Summer 2027'])
    expect(splitTerms('2027 (Co-op / Intern)')).toEqual(['2027, term not listed'])
    expect(splitTerms('8-month co-op')).toEqual(['Other'])
  })
})

describe('filters', () => {
  const { roles } = sampleRadar()
  const today = new Date()
  const none = { saved: {}, applied: {} }

  it('searches every word and puts closed roles last', () => {
    const found = roles.filter((role) => matches(role, { ...NO_FILTERS, query: 'toronto northlane' }, none, today))
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((role) => role.company === 'Northlane')).toBe(true)
    const open = sortRoles(roles.filter((role) => role.section === 'open'), 'deadline', today)
    expect(isClosed(open.at(-1)!, today)).toBe(true)
    expect(groupLabel(open[0], 'deadline', today)).toBe('Within 7 days')
  })
})

describe('loading', () => {
  afterEach(() => vi.unstubAllGlobals())
  const reply = (text: string, type: string, status = 200) => new Response(text, { status, headers: { 'content-type': type } })

  it('reports a private sheet', async () => {
    vi.stubGlobal('fetch', async () => reply('<!DOCTYPE html>', 'text/html', 401))
    await expect(loadRadar('x')).rejects.toMatchObject({ kind: 'private' } satisfies Partial<SheetError>)
  })

  it('tells a login redirect from being offline', async () => {
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      if (init.redirect === 'manual') return { type: 'opaqueredirect' }
      throw new TypeError('Failed to fetch')
    })
    await expect(loadRadar('x')).rejects.toMatchObject({ kind: 'private' })
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('Failed to fetch')))
    await expect(loadRadar('x')).rejects.toMatchObject({ kind: 'network' })
  })

  it('recovers cells GViz blanked from the CSV export, and names tabs that fail', async () => {
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('gid=1204533091')) return reply('Run\n2026-12-20 10:00\n', 'text/csv')
      if (url.includes('gid=327756496')) return reply('nope', 'text/csv')
      return reply(url.includes('/export') ? plain + body : plain + body.replace('Rolling', ''), 'text/csv')
    })
    const data = await loadRadar('x')
    expect(data.failedTabs).toEqual(['Product'])
    expect(data.roles.find((role) => role.company === 'Beta')?.deadlineRaw).toBe('Rolling')
    expect(data.roles).toHaveLength(3)
  })

  it('reads sheet IDs from links', () => {
    const id = '14Bi1NUO8jxyCFv-6jsTsH8cs5IilMSwjKv7U8f0fzcw'
    expect(readSheetId(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=1`)).toBe(id)
    expect(readSheetId('hello')).toBeNull()
  })
})

import { parseCsv } from './csv'
import { mergeRoles, parseLastRun, parseTab } from './parse'
import { CATEGORIES, RUN_LOG_GID, type Category, type RadarData, type Role } from './types'

export type SheetErrorKind = 'private' | 'network' | 'format'

export class SheetError extends Error {
  kind: SheetErrorKind
  constructor(kind: SheetErrorKind, message: string) {
    super(message)
    this.kind = kind
  }
}

const TIMEOUT_MS = 20_000

export function sheetUrl(sheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/edit`
}

/** Accepts a bare spreadsheet ID or any Google Sheets link. */
export function readSheetId(input: string): string | null {
  const text = input.trim()
  const fromLink = text.match(/\/spreadsheets\/d\/([\w-]{20,})/)
  if (fromLink) return fromLink[1]
  return /^[\w-]{20,}$/.test(text) ? text : null
}

function request(url: string, redirect: RequestRedirect): Promise<Response> {
  return fetch(url, { credentials: 'omit', cache: 'no-store', redirect, signal: AbortSignal.timeout(TIMEOUT_MS) })
}

/**
 * Google redirects signed-out readers of a private sheet to a login page the browser won't let us
 * read, which fails just like being offline. Stopping at the redirect tells the two apart.
 */
async function redirectsToLogin(url: string): Promise<boolean> {
  try {
    return (await request(url, 'manual')).type === 'opaqueredirect'
  } catch {
    return false
  }
}

async function fetchCsv(url: string): Promise<string[][]> {
  let response: Response
  let text: string
  try {
    response = await request(url, 'follow')
    text = await response.text()
  } catch {
    if (await redirectsToLogin(url)) throw new SheetError('private', 'Google redirected to a sign-in page')
    throw new SheetError('network', 'Google Sheets could not be reached')
  }
  const isPage = /text\/html/i.test(response.headers.get('content-type') ?? '') || /^\s*</.test(text)
  if ([401, 403, 404].includes(response.status) || (response.ok && isPage)) {
    throw new SheetError('private', 'Google asked for a sign-in instead of returning the sheet')
  }
  if (!response.ok) throw new SheetError('network', `Google Sheets answered with error ${response.status}`)
  return parseCsv(text)
}

function gvizUrl(sheetId: string, gid: string, headers: number): string {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&gid=${gid}&headers=${headers}`
}

function exportUrl(sheetId: string, gid: string): string {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`
}

/**
 * GViz gives each column one type and blanks the cells that don't fit, so "Rolling" vanishes from a
 * column of dates. When a tab has such blanks, the plain CSV export is read to recover them.
 */
function mayHaveLostCells(roles: Role[]): boolean {
  return roles.some((role) => !role.deadlineRaw || !role.postedRaw || !role.compensation || !role.addedRaw)
}

async function loadTab(sheetId: string, category: Category, gid: string, now: Date): Promise<Role[]> {
  const roles = parseTab(await fetchCsv(gvizUrl(sheetId, gid, 2)), category, now)
  if (!mayHaveLostCells(roles)) return roles
  try {
    const exact = parseTab(await fetchCsv(exportUrl(sheetId, gid)), category, now)
    return exact.length >= roles.length ? exact : roles
  } catch {
    return roles
  }
}

export async function loadRadar(sheetId: string): Promise<RadarData> {
  const now = new Date()
  const [tabs, log] = await Promise.all([
    Promise.allSettled(CATEGORIES.map(({ name, gid }) => loadTab(sheetId, name, gid, now))),
    fetchCsv(gvizUrl(sheetId, RUN_LOG_GID, 1)).catch((): string[][] => []),
  ])

  const roles: Role[] = []
  const failedTabs: Category[] = []
  const reasons: unknown[] = []
  tabs.forEach((tab, index) => {
    if (tab.status === 'fulfilled') roles.push(...tab.value)
    else {
      failedTabs.push(CATEGORIES[index].name)
      reasons.push(tab.reason)
    }
  })

  if (failedTabs.length === CATEGORIES.length) {
    const known = reasons.filter((reason) => reason instanceof SheetError)
    throw known.find((reason) => reason.kind === 'private') ?? known[0] ?? new SheetError('format', 'No tab has the expected Company and Role columns')
  }
  return { roles: mergeRoles(roles), lastRun: parseLastRun(log, now), failedTabs, fetchedAt: now }
}

import { daysUntil, formatMonth } from './dates'
import { isClosed } from './parse'
import type { Category, Role, Section } from './types'

export type Sort = 'newest' | 'deadline' | 'company'
export type Tracking = 'Saved' | 'Applied'

export interface Filters {
  query: string
  years: string[]
  places: string[]
  terms: string[]
  tracking: Tracking[]
  paid: boolean
  fresh: boolean
  urgent: boolean
}

export const NO_FILTERS: Filters = {
  query: '',
  years: [],
  places: [],
  terms: [],
  tracking: [],
  paid: false,
  fresh: false,
  urgent: false,
}

export interface Tracker {
  saved: Record<string, string>
  applied: Record<string, string>
}

const URGENT_DAYS = 7

export function listedAt(role: Role): Date | null {
  return (role.posted ?? role.added)?.date ?? null
}

export function daysLeft(role: Role, now: Date): number | null {
  if (role.section !== 'open' || !role.deadline || role.deadline.precision === 'month') return null
  return isClosed(role, now) ? null : daysUntil(role.deadline.date, now)
}

export function isUrgent(role: Role, now: Date): boolean {
  const days = daysLeft(role, now)
  return days !== null && days <= URGENT_DAYS
}

export function isFresh(role: Role, now: Date): boolean {
  const date = listedAt(role)
  if (!date || isClosed(role, now)) return false
  const age = -daysUntil(date, now)
  return age >= 0 && age <= 7
}

export function inView(role: Role, section: Section, category: Category | 'All'): boolean {
  return role.section === section && (category === 'All' || role.categories.includes(category))
}

export function matches(role: Role, filters: Filters, tracker: Tracker, now: Date): boolean {
  if (filters.years.length && !filters.years.includes(role.yearLevel)) return false
  if (filters.terms.length && !role.terms.some((term) => filters.terms.includes(term))) return false
  if (filters.places.length && !role.places.some((place) => filters.places.includes(place))) return false
  if (filters.tracking.length) {
    const tracked = { Saved: role.id in tracker.saved, Applied: role.id in tracker.applied }
    if (!filters.tracking.some((state) => tracked[state])) return false
  }
  if (filters.paid && !role.compensation) return false
  if (filters.fresh && !isFresh(role, now)) return false
  if (filters.urgent && !isUrgent(role, now)) return false

  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = [role.company, role.title, role.subTrack, role.location, role.notes].join(' ').toLowerCase()
  return words.every((word) => text.includes(word))
}

function compareDates(a: Date | null | undefined, b: Date | null | undefined, direction: 1 | -1): number {
  if (!a && !b) return 0
  if (!a) return 1
  if (!b) return -1
  return (a.getTime() - b.getTime()) * direction
}

export function sortRoles(roles: Role[], sort: Sort, now: Date): Role[] {
  return roles.toSorted((a, b) => {
    const closed = Number(isClosed(a, now)) - Number(isClosed(b, now))
    if (closed) return closed
    let order = 0
    if (sort === 'newest') order = compareDates(listedAt(a), listedAt(b), -1)
    if (sort === 'deadline') order = compareDates(a.deadline?.date, b.deadline?.date, 1)
    return order || a.company.localeCompare(b.company) || a.title.localeCompare(b.title)
  })
}

/** Heading a role sits under in the list, or null when the sort needs none. */
export function groupLabel(role: Role, sort: Sort, now: Date): string | null {
  if (isClosed(role, now)) return 'Closed or past deadline'
  if (sort === 'company') return null

  if (role.section === 'upcoming') return role.deadline ? `Expected ${formatMonth(role.deadline.date)}` : 'Opening date not known'

  if (sort === 'newest') {
    const date = listedAt(role)
    if (!date) return 'No date listed'
    const age = -daysUntil(date, now)
    if (age <= 0) return 'Today'
    if (age <= 7) return 'Past 7 days'
    return age <= 30 ? 'Past 30 days' : 'Older'
  }

  if (!role.deadline) return 'Rolling or no deadline listed'
  const days = daysUntil(role.deadline.date, now)
  if (days <= 7) return 'Within 7 days'
  return days <= 30 ? 'Within 30 days' : 'Later'
}

/** Distinct values with how many roles carry each, most common first. */
export function countValues(values: string[]): { value: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count)
}

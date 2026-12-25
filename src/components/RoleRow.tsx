import { memo } from 'react'
import { formatAgo } from '../lib/dates'
import { listedAt, type Tracker } from '../lib/filter'
import { isClosed } from '../lib/parse'
import type { Role, Section } from '../lib/types'
import { ApplyLink } from './ApplyLink'
import { RoleBadges } from './Badges'
import { Deadline } from './Deadline'
import { CompanyLogo } from './CompanyLogo'
import { AppliedButton, SaveButton } from './TrackButtons'

/** Upcoming roles have no pay listed, so that column shows when last year's posting went up. */
export const COLUMN_NAMES: Record<Section, string[]> = {
  open: ['Role & Company', 'Location', 'Compensation', 'Deadline / Posted', 'Action'],
  upcoming: ['Role & Company', 'Location', 'Opened last year', 'Expected to open', 'Action'],
}

export const COLUMN_WIDTHS: Record<Section, string> = {
  open: 'lg:grid-cols-[minmax(0,1fr)_190px_172px_142px_146px]',
  upcoming: 'lg:grid-cols-[minmax(0,1fr)_190px_172px_190px_164px]',
}

interface RoleRowProps {
  role: Role
  now: Date
  saved: boolean
  applied: boolean
  onOpen: (role: Role) => void
  onToggle: (list: keyof Tracker, id: string) => void
}

function Posted({ role, now }: { role: Role; now: Date }) {
  const listed = listedAt(role)
  if (role.section === 'upcoming' || !listed) return null
  return (
    <span className="text-xs text-ink-3">
      {role.posted ? 'Posted' : 'Added'} {role.posted?.precision === 'month' && 'before '}
      <span className="figures">{formatAgo(listed, now)}</span>
    </span>
  )
}

export const RoleRow = memo(function RoleRow({ role, now, saved, applied, onOpen, onToggle }: RoleRowProps) {
  const name = `${role.title} at ${role.company}`
  const isOpen = role.section === 'open'
  const detail = isOpen ? role.compensation : role.lastOpened

  return (
    <article
      className={`group relative grid grid-cols-[minmax(0,1fr)] items-center gap-x-5 gap-y-1.5 px-4 py-3 break-words hover:bg-raised lg:py-2.5 ${COLUMN_WIDTHS[role.section]} ${isClosed(role, now) ? 'opacity-50' : ''}`}
    >
      <div className="flex min-w-0 gap-3 lg:items-center">
        <CompanyLogo company={role.company} applyUrl={role.applyUrl} />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm leading-5 font-medium tracking-[-0.01em] lg:truncate" title={role.title}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => onOpen(role)}
              className="max-w-full text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink lg:truncate"
            >
              {role.title}
            </button>
          </h3>
          <div className="flex items-center gap-x-2 gap-y-1 max-lg:flex-wrap">
            <p className="min-w-0 text-[13px] leading-5 text-ink-2 lg:truncate">
              {role.company}
              {role.subTrack && <span className="ml-2 text-ink-3">{role.subTrack}</span>}
            </p>
            <RoleBadges role={role} />
          </div>
        </div>
      </div>

      <div className="min-w-0 text-[13px] leading-5 max-lg:pl-11">
        <p className="lg:truncate" title={role.location}>
          {role.location || <span className="text-ink-3">Not listed</span>}
        </p>
        <p className="text-xs leading-5 text-ink-3 lg:truncate" title={role.term}>
          {role.term}
        </p>
      </div>

      <p
        className={`min-w-0 text-ink-2 max-lg:pl-11 ${detail ? '' : 'max-lg:hidden'} text-xs ${isOpen ? 'lg:truncate' : 'lg:line-clamp-2'} ${isOpen && detail ? 'figures' : ''}`}
        title={detail}
      >
        {!isOpen && detail && <span className="text-ink-3 lg:hidden">Opened last year: </span>}
        {detail || <span className="text-ink-3">Not listed</span>}
      </p>

      <div className="flex min-w-0 text-[13px] leading-5 max-lg:flex-wrap max-lg:items-baseline max-lg:gap-x-3 max-lg:pl-11 lg:flex-col">
        <div className="lg:line-clamp-2" title={role.deadlineRaw}>
          <Deadline role={role} now={now} />
        </div>
        <Posted role={role} now={now} />
      </div>

      <div className="relative flex w-fit items-center gap-0.5 max-lg:flex-row-reverse max-lg:pl-11 lg:w-full lg:justify-end">
        <SaveButton active={saved} onToggle={() => onToggle('saved', role.id)} roleName={name} />
        <AppliedButton active={applied} onToggle={() => onToggle('applied', role.id)} roleName={name} />
        <span className="inline-flex max-lg:mr-1 lg:ml-1">
          <ApplyLink role={role} />
        </span>
      </div>
    </article>
  )
})

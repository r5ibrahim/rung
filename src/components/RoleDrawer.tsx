import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { formatDayYear, formatFullDay, formatTime } from '../lib/dates'
import type { Tracker } from '../lib/filter'
import { FAST, SLIDE } from '../lib/motion'
import type { Role, SheetDate } from '../lib/types'
import { ApplyLink } from './ApplyLink'
import { RoleBadges } from './Badges'
import { Deadline } from './Deadline'
import { CompanyLogo } from './CompanyLogo'
import { AppliedButton, SaveButton } from './TrackButtons'

interface RoleDrawerProps {
  role: Role
  now: Date
  tracker: Tracker
  onToggle: (list: keyof Tracker, id: string) => void
  onClose: () => void
}

const FOCUSABLE = 'a[href], button:not(:disabled)'
const LINK = /(https?:\/\/[^\s<>"')\]]+)/g

function Linkified({ text }: { text: string }) {
  return text.split(LINK).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="break-all text-ink underline underline-offset-4">
        {part}
      </a>
    ) : (
      part
    ),
  )
}

function SourceText({ role }: { role: Role }) {
  if (!role.sourceUrl) return role.source
  return (
    <a href={role.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:decoration-current">
      {new URL(role.sourceUrl).hostname.replace(/^www\./, '')}
    </a>
  )
}

function dateText(raw: string, parsed: SheetDate | null): string {
  if (!parsed || parsed.precision === 'month' || /\bago\b/i.test(raw)) return raw
  const day = formatFullDay(parsed.date)
  return parsed.precision === 'time' ? `${day}, ${formatTime(parsed.date)} ET` : day
}

export function RoleDrawer({ role, now, tracker, onToggle, onClose }: RoleDrawerProps) {
  const isWide = useMediaQuery('(min-width: 640px)')
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const opener = document.activeElement
    panel.current?.focus()
    // Swap the scrollbar for padding of the same width, so the page holds still behind a flush drawer.
    const root = document.documentElement
    const scrollbar = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    root.style.scrollbarGutter = 'auto'
    document.body.style.paddingRight = `${scrollbar}px`

    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') closeRef.current()
      if (event.key !== 'Tab' || !panel.current) return
      const stops = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const edge = event.shiftKey ? stops[0] : stops.at(-1)
      const atStart = event.shiftKey && document.activeElement === panel.current
      if (document.activeElement === edge || atStart) {
        event.preventDefault()
        ;(event.shiftKey ? stops.at(-1) : stops[0])?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      root.style.overflow = ''
      root.style.scrollbarGutter = ''
      document.body.style.paddingRight = ''
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [])

  const appliedOn = tracker.applied[role.id]
  const offscreen = isWide ? { x: '100%', y: 0 } : { x: 0, y: '100%' }
  const isOpen = role.section === 'open'
  const facts: [name: string, value: ReactNode, isFigure?: boolean][] = [
    ['Location', role.location],
    ['Term', role.term],
    ['Year level', role.yearLevel],
    [isOpen ? 'Deadline' : 'Expected to open', dateText(role.deadlineRaw, role.deadline), isOpen && !!role.deadline],
    ['Opened last year', role.lastOpened],
    ['Compensation', role.compensation, true],
    ['Sub-track', role.subTrack],
    ['Category', role.categories.join(', ')],
    ['Status', role.status],
    ['Posted', dateText(role.postedRaw, role.posted), !!role.posted],
    ['Added to the sheet', dateText(role.addedRaw, role.added), !!role.added],
    ['Source', role.source && <SourceText role={role} />],
    ['You applied', appliedOn && formatDayYear(new Date(appliedOn)), true],
  ]

  return (
    <div className="fixed inset-0 z-50">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={FAST}
        onClick={onClose}
        className="absolute inset-0 bg-overlay"
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        initial={offscreen}
        animate={{ x: 0, y: 0 }}
        exit={{ ...offscreen, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
        transition={SLIDE}
        className="absolute flex flex-col border-line-strong bg-surface shadow-float outline-none max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[88dvh] max-sm:rounded-t-xl max-sm:border-t sm:inset-y-0 sm:right-0 sm:w-[460px] sm:border-l"
      >
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <CompanyLogo company={role.company} applyUrl={role.applyUrl} large />
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="-mt-1 -mr-1 grid size-8 place-items-center rounded-md text-ink-3 hover:bg-raised hover:text-ink"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
          <h2 id="drawer-title" className="mt-4 text-lg leading-snug font-semibold tracking-[-0.02em] text-balance">
            {role.title}
          </h2>
          <p className="mt-0.5 text-ink-2">{role.company}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
            {isOpen && <Deadline role={role} now={now} />}
            <RoleBadges role={role} />
          </div>

          {role.notes && (
            <section className="mt-6">
              <h3 className="text-[13px] text-ink-3">Notes</h3>
              <p className="mt-1 leading-relaxed whitespace-pre-line">
                <Linkified text={role.notes} />
              </p>
            </section>
          )}

          <dl className="mt-6 border-t border-line text-[13px]">
            {facts.map(([name, value, isFigure]) =>
              value ? (
                <div key={name} className="grid grid-cols-[132px_1fr] gap-4 border-b border-line py-2">
                  <dt className="text-ink-3">{name}</dt>
                  <dd className={`min-w-0 break-words ${isFigure ? 'figures' : ''}`}>{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line p-4 sm:px-6">
          <SaveButton labelled active={role.id in tracker.saved} onToggle={() => onToggle('saved', role.id)} roleName={role.title} />
          <AppliedButton labelled active={!!appliedOn} onToggle={() => onToggle('applied', role.id)} roleName={role.title} />
          <ApplyLink role={role} wide />
        </div>
      </motion.div>
    </div>
  )
}

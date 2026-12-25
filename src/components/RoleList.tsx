import { motion } from 'framer-motion'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { groupLabel, type Sort, type Tracker } from '../lib/filter'
import { FAST } from '../lib/motion'
import type { Role, Section } from '../lib/types'
import { COLUMN_NAMES, COLUMN_WIDTHS, RoleRow } from './RoleRow'

const PAGE = 40

function TableFrame({ section, children }: { section: Section; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div
        aria-hidden
        className={`sticky top-14 z-10 hidden gap-x-5 rounded-t-lg border-b border-line bg-surface px-4 py-2 text-xs font-medium text-ink-3 lg:grid ${COLUMN_WIDTHS[section]}`}
      >
        {COLUMN_NAMES[section].map((name) => (
          <span key={name} className="last:text-right">
            {name}
          </span>
        ))}
      </div>
      {children}
    </div>
  )
}

interface RoleListProps {
  roles: Role[]
  section: Section
  sort: Sort
  now: Date
  tracker: Tracker
  /** Changes whenever the results do, so the list starts from the top again. */
  viewKey: string
  /** Changes on filter, tab and sort clicks but not while typing, which would flicker. */
  fadeKey: string
  onOpen: (role: Role) => void
  onToggle: (list: keyof Tracker, id: string) => void
}

interface Group {
  label: string | null
  roles: Role[]
}

/** Roles arrive sorted, so each group is a consecutive run. */
function groupRoles(roles: Role[], sort: Sort, now: Date): Group[] {
  const groups: Group[] = []
  for (const role of roles) {
    const label = groupLabel(role, sort, now)
    const last = groups.at(-1)
    if (last && last.label === label) last.roles.push(role)
    else groups.push({ label, roles: [role] })
  }
  return groups
}

export function RoleList({ roles, section, sort, now, tracker, viewKey, fadeKey, onOpen, onToggle }: RoleListProps) {
  const [limit, setLimit] = useState(PAGE)
  useEffect(() => setLimit(PAGE), [viewKey])

  const groups = useMemo(() => groupRoles(roles, sort, now), [roles, sort, now])
  let room = limit

  return (
    <TableFrame section={section}>
      <motion.div key={fadeKey} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={FAST}>
        {groups.map((group) => {
          const shown = group.roles.slice(0, Math.max(room, 0))
          room -= group.roles.length
          if (shown.length === 0) return null
          return (
            <section key={group.label ?? 'all'} className="border-t border-line first:border-t-0">
              {group.label && (
                <h2 className="flex items-center gap-2 border-b border-line bg-bg/60 px-4 py-1.5 text-xs font-medium text-ink-2">
                  {group.label}
                  <span className="figures font-normal text-ink-3">{group.roles.length}</span>
                </h2>
              )}
              <ul className="divide-y divide-line">
                {shown.map((role) => (
                  <li key={role.id}>
                    <RoleRow
                      role={role}
                      now={now}
                      saved={role.id in tracker.saved}
                      applied={role.id in tracker.applied}
                      onOpen={onOpen}
                      onToggle={onToggle}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </motion.div>
      {limit < roles.length && (
        <motion.div
          key={limit}
          viewport={{ margin: '600px' }}
          onViewportEnter={() => setLimit(limit + PAGE)}
          className="h-px"
        />
      )}
    </TableFrame>
  )
}

const SKELETON_TITLES = ['w-64', 'w-48', 'w-72', 'w-56']

export function ListSkeleton() {
  return (
    <div role="status" aria-label="Reading the sheet">
      <TableFrame section="open">
        <div className="divide-y divide-line">
          {Array.from({ length: 12 }, (_, index) => (
            <div
              key={index}
              className={`grid h-[61px] grid-cols-[minmax(0,1fr)_72px] items-center gap-x-5 px-4 ${COLUMN_WIDTHS.open}`}
            >
              <div className="flex items-center gap-3">
                <div className="skeleton size-8 shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className={`skeleton h-3 max-w-full ${SKELETON_TITLES[index % SKELETON_TITLES.length]}`} />
                  <div className="skeleton h-2.5 w-28" />
                </div>
              </div>
              <div className="skeleton hidden h-3 w-32 lg:block" />
              <div className="skeleton hidden h-3 w-28 lg:block" />
              <div className="skeleton hidden h-3 w-20 lg:block" />
              <div className="skeleton h-8 w-[72px] justify-self-end" />
            </div>
          ))}
        </div>
      </TableFrame>
    </div>
  )
}

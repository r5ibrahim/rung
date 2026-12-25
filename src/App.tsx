import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { FilterBar, type FacetOptions } from './components/FilterBar'
import { Header } from './components/Header'
import { RoleDrawer } from './components/RoleDrawer'
import { ListSkeleton, RoleList } from './components/RoleList'
import { SetupBanner } from './components/SetupBanner'
import { Summary, type Metric, type SyncState } from './components/Summary'
import { CategoryTabs, SectionSwitch } from './components/Tabs'
import { useRadar } from './hooks/useRadar'
import { useTheme } from './hooks/useTheme'
import { useTracker } from './hooks/useTracker'
import { NO_FILTERS, countValues, inView, isFresh, isUrgent, matches, sortRoles, type Filters, type Sort } from './lib/filter'
import { SLIDE } from './lib/motion'
import { compareTerms, isClosed } from './lib/parse'
import { CATEGORIES, type Category, type Role, type Section } from './lib/types'

const NO_ROLES: Role[] = []

function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export default function App() {
  const radar = useRadar()
  const { tracker, toggle } = useTracker()
  const { isDark, toggleTheme } = useTheme()
  const now = useNow()

  const [section, setSection] = useState<Section>('open')
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [chosenSort, setSort] = useState<Sort>('newest')
  // Upcoming roles haven't been posted, so "newest" means nothing there.
  const sort = section === 'upcoming' && chosenSort === 'newest' ? 'deadline' : chosenSort
  const [openRole, setOpenRole] = useState<Role | null>(null)
  const [setupOpen, setSetupOpen] = useState(false)

  useEffect(() => {
    if (radar.error) setSetupOpen(true)
    else if (!radar.loading) setSetupOpen(false)
  }, [radar.error, radar.loading])

  const roles = radar.data?.roles ?? NO_ROLES
  const active = useMemo(() => roles.filter((role) => role.section === 'open' && !isClosed(role, now)), [roles, now])
  const freshCount = useMemo(() => active.filter((role) => isFresh(role, now)).length, [active, now])
  const urgentCount = useMemo(() => active.filter((role) => isUrgent(role, now)).length, [active, now])

  const categoryCounts = useMemo(() => {
    const live = section === 'open' ? active : roles.filter((role) => role.section === 'upcoming')
    const names = ['All', ...CATEGORIES.map(({ name }) => name)] as const
    return Object.fromEntries(names.map((name) => [name, live.filter((role) => inView(role, section, name)).length])) as Record<
      Category | 'All',
      number
    >
  }, [roles, active, section])

  const sectionCounts = {
    open: active.filter((role) => inView(role, 'open', category)).length,
    upcoming: roles.filter((role) => inView(role, 'upcoming', category)).length,
  }

  const scoped = useMemo(() => roles.filter((role) => inView(role, section, category)), [roles, section, category])
  const options: FacetOptions = useMemo(
    () => ({
      years: countValues(scoped.map((role) => role.yearLevel)),
      terms: countValues(scoped.flatMap((role) => role.terms)).sort((a, b) => compareTerms(a.value, b.value)),
      places: countValues(scoped.flatMap((role) => role.places)),
      tracking: [
        { value: 'Saved', count: scoped.filter((role) => role.id in tracker.saved).length },
        { value: 'Applied', count: scoped.filter((role) => role.id in tracker.applied).length },
      ],
    }),
    [scoped, tracker],
  )

  const applied = useDeferredValue(filters)
  const visible = useMemo(
    () =>
      sortRoles(
        scoped.filter((role) => matches(role, applied, tracker, now)),
        sort,
        now,
      ),
    [scoped, applied, tracker, now, sort],
  )

  const closedCount = visible.filter((role) => isClosed(role, now)).length

  const fadeKey = `${section}|${category}|${sort}|${JSON.stringify({ ...applied, query: '' })}`
  const viewKey = `${fadeKey}|${applied.query}`
  const controls = useRef<HTMLDivElement>(null)
  const lastView = useRef(viewKey)

  // Changing the view from deep in the list should show its first results, not its last.
  useEffect(() => {
    if (lastView.current === viewKey) return
    lastView.current = viewKey
    if (controls.current && controls.current.getBoundingClientRect().top < 0) controls.current.scrollIntoView()
  }, [viewKey])

  const updateFilters = useCallback((change: Partial<Filters>) => setFilters((current) => ({ ...current, ...change })), [])

  /** Shortcuts in the summary cover every open role, so they start from a clean slate. */
  function showOnly(change: Partial<Filters>): void {
    setSection('open')
    setCategory('All')
    setFilters({ ...NO_FILTERS, ...change })
  }

  const isFirstLoad = radar.loading && !radar.data

  let syncState: SyncState = 'live'
  if (radar.loading) syncState = 'loading'
  else if (radar.isSample) syncState = 'sample'
  else if (radar.error) syncState = 'stale'

  const metrics: Metric[] = [
    {
      label: 'Open',
      count: active.length,
      active: section === 'open' && category === 'All' && JSON.stringify(filters) === JSON.stringify(NO_FILTERS),
      onClick: () => showOnly({}),
    },
    {
      label: 'New this week',
      count: freshCount,
      active: filters.fresh,
      onClick: () => (filters.fresh ? updateFilters({ fresh: false }) : showOnly({ fresh: true })),
    },
    {
      label: 'Closing ≤7d',
      count: urgentCount,
      active: filters.urgent,
      tone: 'urgent',
      onClick: () => (filters.urgent ? updateFilters({ urgent: false }) : showOnly({ urgent: true })),
    },
  ]

  return (
    <MotionConfig reducedMotion="user">
      <Header
        query={filters.query}
        onQuery={(query) => updateFilters({ query })}
        loading={radar.loading}
        onRefresh={radar.refresh}
        onOpenSetup={() => setSetupOpen((open) => !open)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      {radar.isSample && (
        <div className="border-b border-line bg-surface">
          <p className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-[13px] text-ink-2 sm:px-6">
            <span>You’re viewing sample data. These companies and roles are made up.</span>
            <button
              type="button"
              onClick={radar.refresh}
              disabled={radar.loading}
              className="font-medium text-ink underline underline-offset-4"
            >
              {radar.loading ? 'Checking your sheet…' : 'Load my sheet'}
            </button>
          </p>
        </div>
      )}

      <main className="mx-auto max-w-[1320px] px-4 pb-20 sm:px-6">
        <AnimatePresence initial={false}>
          {setupOpen && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={SLIDE}
              className="overflow-hidden"
            >
              <div className="pt-5">
                <SetupBanner
                  error={radar.error}
                  loading={radar.loading}
                  sheetId={radar.sheetId}
                  isSample={radar.isSample}
                  onRetry={radar.refresh}
                  onSample={radar.showSample}
                  onSheet={radar.changeSheet}
                  onDismiss={() => setSetupOpen(false)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isFirstLoad && !setupOpen && (
          <div className="space-y-4 pt-5">
            <Summary metrics={[]} state="loading" lastRun={null} now={now} />
            <div className="skeleton h-8 max-w-3xl" />
            <div className="skeleton h-8 max-w-md" />
            <ListSkeleton />
          </div>
        )}

        {!radar.data && !radar.loading && !setupOpen && (
          <EmptyState title="No listings loaded" action="Show setup steps" onAction={() => setSetupOpen(true)}>
            The sheet hasn’t been read yet.
          </EmptyState>
        )}

        {radar.data && (
          <>
            <div className="pt-5 pb-4">
              <Summary metrics={metrics} state={syncState} lastRun={radar.data.lastRun} now={now} />
            </div>

            {radar.data.failedTabs.length > 0 && (
              <p
                role="alert"
                className="mb-4 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-[13px] text-urgent"
              >
                {radar.data.failedTabs.join(', ')} couldn’t be read, so those roles are missing. Refresh to try again.
              </p>
            )}

            <div ref={controls} className="scroll-mt-28 space-y-2.5 pb-3 md:scroll-mt-18">
              <div className="flex flex-col gap-2.5 xl:flex-row-reverse xl:items-center xl:justify-between">
                <div className="flex max-xl:*:flex-1 sm:max-xl:*:flex-none">
                  <SectionSwitch section={section} counts={sectionCounts} onChange={setSection} />
                </div>
                <CategoryTabs category={category} counts={categoryCounts} onChange={setCategory} />
              </div>
              <FilterBar
                filters={filters}
                options={options}
                section={section}
                sort={sort}
                shown={visible.length - closedCount}
                closed={closedCount}
                onFilters={updateFilters}
                onSort={setSort}
              />
            </div>

            {visible.length > 0 ? (
              <RoleList
                roles={visible}
                section={section}
                sort={sort}
                now={now}
                tracker={tracker}
                viewKey={viewKey}
                fadeKey={fadeKey}
                onOpen={setOpenRole}
                onToggle={toggle}
              />
            ) : scoped.length > 0 ? (
              <EmptyState title="No roles match these filters" action="Clear all" onAction={() => setFilters(NO_FILTERS)}>
                Try fewer filters or a different search.
              </EmptyState>
            ) : (
              <EmptyState title={section === 'open' ? 'Nothing open here right now' : 'Nothing expected here yet'}>
                New rows show up here as soon as they’re in the sheet.
              </EmptyState>
            )}
          </>
        )}
      </main>

      <AnimatePresence>
        {openRole && (
          <RoleDrawer
            key={openRole.id}
            role={openRole}
            now={now}
            tracker={tracker}
            onToggle={toggle}
            onClose={() => setOpenRole(null)}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}

interface EmptyStateProps {
  title: string
  children: string
  action?: string
  onAction?: () => void
}

function EmptyState({ title, children, action, onAction }: EmptyStateProps) {
  return (
    <div className="mt-5 rounded-lg border border-line bg-surface py-20 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-0.5 text-[13px] text-ink-2">{children}</p>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 h-8 rounded-md border border-line-strong px-3 text-[13px] font-medium hover:bg-raised"
        >
          {action}
        </button>
      )}
    </div>
  )
}

import { daysUntil, formatDay, formatTime } from '../lib/dates'
import type { SheetDate } from '../lib/types'

export type SyncState = 'live' | 'loading' | 'stale' | 'sample'

interface SyncBadgeProps {
  state: SyncState
  lastRun: SheetDate | null
  now: Date
}

const DOTS: Record<SyncState, string> = {
  live: 'bg-live',
  loading: 'bg-ink-3 animate-pulse',
  stale: 'bg-soon',
  sample: 'bg-ink-3',
}

const LABELS: Record<SyncState, string> = {
  live: 'Live',
  loading: 'Syncing',
  stale: 'Refresh failed',
  sample: 'Sample data',
}

function lastRunText(lastRun: SheetDate, now: Date): string {
  const day = daysUntil(lastRun.date, now) === 0 ? 'Today' : formatDay(lastRun.date)
  return lastRun.precision === 'time' ? `${day}, ${formatTime(lastRun.date)} ET` : day
}

function SyncBadge({ state, lastRun, now }: SyncBadgeProps) {
  return (
    <p role="status" className="flex items-center gap-2 text-[13px] whitespace-nowrap text-ink-2">
      <span aria-hidden className={`size-1.5 rounded-full ${DOTS[state]}`} />
      {LABELS[state]}
      {lastRun && (
        <span className="text-ink-3">
          Updated <span className="figures text-xs">{lastRunText(lastRun, now)}</span>
        </span>
      )}
    </p>
  )
}

export interface Metric {
  label: string
  count: number
  active: boolean
  tone?: 'urgent'
  onClick: () => void
}

function MetricChip({ label, count, active, tone, onClick }: Metric) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-8 items-center justify-center gap-2 rounded-md border px-2.5 text-[13px] whitespace-nowrap ${active ? 'border-ink-3 bg-raised text-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'}`}
    >
      <span className={`figures font-medium ${tone === 'urgent' && count > 0 ? 'text-urgent' : 'text-ink'}`}>{count}</span>
      {label}
    </button>
  )
}

interface SummaryProps extends SyncBadgeProps {
  metrics: Metric[]
}

export function Summary({ metrics, ...sync }: SummaryProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
        <h1 className="text-lg font-semibold tracking-[-0.025em]">Internships</h1>
        <SyncBadge {...sync} />
      </div>
      {metrics.length > 0 && (
        <div role="group" aria-label="Quick views" className="flex gap-1.5 max-sm:w-full max-sm:*:flex-auto">
          {metrics.map((metric) => (
            <MetricChip key={metric.label} {...metric} />
          ))}
        </div>
      )}
    </div>
  )
}

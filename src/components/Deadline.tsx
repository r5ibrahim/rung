import { formatDay } from '../lib/dates'
import { daysLeft, isUrgent } from '../lib/filter'
import { isClosed } from '../lib/parse'
import type { Role } from '../lib/types'

const LAST_CALL_DAYS = 2

function countdown(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `${days}d left`
}

/** The one place colour appears in the list: red for the last two days, amber for the rest of the week. */
export function Deadline({ role, now }: { role: Role; now: Date }) {
  const days = daysLeft(role, now)
  if (role.section === 'upcoming') {
    return <span className={role.deadline ? '' : 'text-ink-3'}>{role.deadlineRaw || 'Not known'}</span>
  }
  if (!role.deadline || role.deadline.precision === 'month') {
    return <span className="text-ink-3">{role.deadlineRaw || 'Not listed'}</span>
  }
  const date = formatDay(role.deadline.date)
  if (days === null || !isUrgent(role, now)) {
    return <span className="figures">{isClosed(role, now) ? `Closed ${date}` : date}</span>
  }
  const isLastCall = days <= LAST_CALL_DAYS
  return (
    <span className={`figures inline-flex items-center gap-1.5 font-medium ${isLastCall ? 'text-urgent' : 'text-soon'}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${isLastCall ? 'bg-urgent' : 'bg-soon'}`} />
      {countdown(days)}
      <span className="font-normal text-ink-2">{date}</span>
    </span>
  )
}

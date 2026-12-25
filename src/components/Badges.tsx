import type { Role } from '../lib/types'

const CHIP = 'inline-flex h-5 shrink-0 items-center rounded border px-1.5 text-[11.5px] whitespace-nowrap'

/** Only the two facts worth spotting from across the list. Pay and dates have their own columns. */
export function RoleBadges({ role }: { role: Role }) {
  return (
    <>
      {role.isFirstYear && <span className={`${CHIP} border-line-strong bg-raised font-medium text-ink`}>First-Year Priority</span>}
      {role.isRemote && <span className={`${CHIP} border-line text-ink-2`}>Remote</span>}
    </>
  )
}

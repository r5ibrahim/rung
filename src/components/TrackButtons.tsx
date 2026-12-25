import { motion } from 'framer-motion'
import { Bookmark } from 'lucide-react'
import type { ReactNode } from 'react'
import { SLIDE } from '../lib/motion'

interface TrackButtonProps {
  active: boolean
  onToggle: () => void
  roleName: string
  labelled?: boolean
}

interface ToggleProps extends TrackButtonProps {
  action: string
  offLabel: string
  onLabel: string
  children: ReactNode
}

function Toggle({ active, onToggle, labelled, action, offLabel, onLabel, children }: ToggleProps) {
  const label = active ? onLabel : offLabel
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={labelled ? undefined : action}
      title={label}
      onClick={onToggle}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md text-[13px] font-medium transition-transform duration-100 active:scale-94 ${labelled ? 'h-9 border border-line-strong px-3 hover:bg-raised' : 'size-8 hover:bg-line'} ${active ? 'text-ink' : 'text-ink-3 hover:text-ink'}`}
    >
      {children}
      {labelled && label}
    </button>
  )
}

export function SaveButton(props: TrackButtonProps) {
  return (
    <Toggle {...props} action={`Save ${props.roleName}`} offLabel="Save" onLabel="Saved">
      <Bookmark
        size={15}
        className={`transition-[fill] duration-150 ${props.active ? 'fill-current' : 'fill-transparent'}`}
        aria-hidden
      />
    </Toggle>
  )
}

/** The disc fills and the tick redraws, so marking a role as applied reads as done. */
export function AppliedButton(props: TrackButtonProps) {
  const { active } = props
  return (
    <Toggle {...props} action={`Mark ${props.roleName} as applied`} offLabel="Mark as applied" onLabel="Applied">
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <circle
          cx="10"
          cy="10"
          r="8"
          stroke="currentColor"
          strokeWidth="1.7"
          className={`transition-[fill] duration-150 ${active ? 'fill-current' : 'fill-transparent'}`}
        />
        <motion.path
          key={String(active)}
          d="M6.6 10.3l2.3 2.3 4.6-4.9"
          strokeWidth="1.8"
          className={active ? 'stroke-bg' : 'stroke-current'}
          initial={active ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={SLIDE}
        />
      </svg>
    </Toggle>
  )
}

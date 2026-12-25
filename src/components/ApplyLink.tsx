import { ArrowUpRight } from 'lucide-react'
import type { Role } from '../lib/types'

interface ApplyLinkProps {
  role: Role
  wide?: boolean
}

export function ApplyLink({ role, wide = false }: ApplyLinkProps) {
  const size = wide ? 'h-9 flex-1 px-4 text-sm' : 'h-8 px-2.5 text-[13px]'
  // In the list the button only turns solid on the row being pointed at.
  const tone = wide
    ? 'border-ink bg-ink text-bg hover:opacity-90'
    : 'border-line-strong text-ink group-hover:border-ink group-hover:bg-ink group-hover:text-bg focus-visible:border-ink focus-visible:bg-ink focus-visible:text-bg'
  if (!role.applyUrl) {
    return <span className={`inline-flex items-center justify-center whitespace-nowrap text-ink-3 ${size}`}>No link listed</span>
  }
  const isOpen = role.section === 'open'
  const action = isOpen ? `Apply to ${role.title} at ${role.company}` : `${role.company} careers page for ${role.title}`
  const upcomingLabel = wide ? 'Careers page' : 'Careers'
  return (
    <a
      href={role.applyUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${action} (opens in a new tab)`}
      className={`inline-flex items-center justify-center gap-1 rounded-md border font-medium ${tone} ${size}`}
    >
      {isOpen ? 'Apply' : upcomingLabel}
      <ArrowUpRight size={14} aria-hidden />
    </a>
  )
}

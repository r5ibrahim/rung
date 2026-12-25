import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { SLIDE } from '../lib/motion'
import { CATEGORIES, type Category, type Section } from '../lib/types'

interface SectionSwitchProps {
  section: Section
  counts: Record<Section, number>
  onChange: (section: Section) => void
}

const SECTIONS: { value: Section; label: string }[] = [
  { value: 'open', label: 'Open Now' },
  { value: 'upcoming', label: 'Upcoming & Expected' },
]

export function SectionSwitch({ section, counts, onChange }: SectionSwitchProps) {
  return (
    <div role="group" aria-label="Role status" className="flex shrink-0 rounded-lg border border-line bg-surface p-0.5">
      {SECTIONS.map(({ value, label }) => {
        const active = section === value
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={`relative flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap ${active ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}
          >
            {active && (
              <motion.span
                layoutId="section-pill"
                transition={SLIDE}
                className="absolute inset-0 rounded-md border border-line-strong bg-raised"
              />
            )}
            <span className="relative">{label}</span>
            <span className="figures relative text-xs font-normal text-ink-3">{counts[value]}</span>
          </button>
        )
      })}
    </div>
  )
}

interface CategoryTabsProps {
  category: Category | 'All'
  counts: Record<Category | 'All', number>
  onChange: (category: Category | 'All') => void
}

const NAMES: (Category | 'All')[] = ['All', ...CATEGORIES.map(({ name }) => name)]

export function CategoryTabs({ category, counts, onChange }: CategoryTabsProps) {
  const strip = useRef<HTMLDivElement>(null)

  // Scroll only the strip, never the page, to keep the active tab visible on narrow screens.
  useEffect(() => {
    const tab = strip.current?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (tab && strip.current) {
      strip.current.scrollTo({ left: tab.offsetLeft - strip.current.clientWidth / 2 + tab.clientWidth / 2, behavior: 'smooth' })
    }
  }, [category])

  return (
    <div
      ref={strip}
      role="group"
      aria-label="Category"
      className="no-scrollbar relative flex min-w-0 gap-0.5 overflow-x-auto p-0.5 max-xl:-mx-4 max-xl:px-4 sm:max-xl:-mx-6 sm:max-xl:px-6"
    >
      {NAMES.map((name) => {
        const active = category === name
        return (
          <button
            key={name}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(name)}
            className={`relative flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium ${active ? 'text-bg' : 'text-ink-2 hover:bg-raised hover:text-ink'}`}
          >
            {active && <motion.span layoutId="category-pill" transition={SLIDE} className="absolute inset-0 rounded-md bg-ink" />}
            <span className="relative">{name}</span>
            <span className={`figures relative text-xs font-normal ${active ? 'text-bg/65' : 'text-ink-3'}`}>{counts[name]}</span>
          </button>
        )
      })}
    </div>
  )
}

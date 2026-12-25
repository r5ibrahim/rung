import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownWideNarrow, Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { NO_FILTERS, type Filters, type Sort } from '../lib/filter'
import type { Section } from '../lib/types'
import { FAST } from '../lib/motion'

interface Option {
  value: string
  count: number
}

const PILL = 'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium whitespace-nowrap'

function pill(active: boolean): string {
  return `${PILL} ${active ? 'border-ink-3 bg-raised text-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'}`
}

interface MenuProps {
  label: ReactNode
  name: string
  active: boolean
  alignEnd?: boolean
  children: (close: () => void) => ReactNode
}

function Menu({ label, name, active, alignEnd = false, children }: MenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    function onPointer(event: PointerEvent): void {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function close(): void {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className={pill(active)}
      >
        {label}
        <ChevronDown
          size={13}
          className={`text-ink-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="group"
            aria-label={name}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={FAST}
            className={`z-40 max-h-80 overflow-y-auto overscroll-contain rounded-lg border border-line-strong bg-surface p-1 shadow-float max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 sm:absolute sm:top-9 sm:min-w-56 ${alignEnd ? 'sm:right-0' : 'sm:left-0'}`}
          >
            {children(close)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface FacetProps {
  name: string
  options: Option[]
  selected: string[]
  onChange: (selected: string[]) => void
}

function Facet({ name, options, selected, onChange }: FacetProps) {
  // A picked value stays listed even when the current tab no longer has it.
  const missing = selected.filter((value) => !options.some((option) => option.value === value))
  const all = [...options, ...missing.map((value) => ({ value, count: 0 }))]
  let label = name
  if (selected.length === 1) label = selected[0]
  if (selected.length > 1) label = `${name}, ${selected.length}`

  return (
    <Menu label={<span className="max-w-48 truncate">{label}</span>} name={name} active={selected.length > 0}>
      {() =>
        all.length === 0 ? (
          <p className="px-2 py-1.5 text-[13px] text-ink-3">Nothing listed in this tab</p>
        ) : (
          all.map(({ value, count }) => {
            const checked = selected.includes(value)
            return (
              <label
                key={value}
                className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 text-[13px] hover:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-ink max-sm:min-h-10"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => onChange(checked ? selected.filter((item) => item !== value) : [...selected, value])}
                />
                <span
                  aria-hidden
                  className={`grid size-4 shrink-0 place-items-center rounded border ${checked ? 'border-ink bg-ink text-bg' : 'border-line-strong'}`}
                >
                  {checked && <Check size={11} strokeWidth={3} />}
                </span>
                <span className="flex-1">{value}</span>
                <span className="figures text-xs text-ink-3">{count}</span>
              </label>
            )
          })
        )
      }
    </Menu>
  )
}

const SORTS: Record<Section, Partial<Record<Sort, string>>> = {
  open: { newest: 'Newest posted', deadline: 'Soonest deadline', company: 'Company A to Z' },
  upcoming: { deadline: 'Opening soonest', company: 'Company A to Z' },
}

export interface FacetOptions {
  years: Option[]
  places: Option[]
  terms: Option[]
  tracking: Option[]
}

interface FilterBarProps {
  filters: Filters
  options: FacetOptions
  section: Section
  sort: Sort
  shown: number
  closed: number
  onFilters: (change: Partial<Filters>) => void
  onSort: (sort: Sort) => void
}

export function FilterBar({ filters, options, section, sort, shown, closed, onFilters, onSort }: FilterBarProps) {
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
      <div className="no-scrollbar flex items-center gap-1.5 max-sm:-mx-4 max-sm:w-screen max-sm:overflow-x-auto max-sm:px-4">
        <Facet name="Year level" options={options.years} selected={filters.years} onChange={(years) => onFilters({ years })} />
        <Facet name="Location" options={options.places} selected={filters.places} onChange={(places) => onFilters({ places })} />
        <Facet name="Term" options={options.terms} selected={filters.terms} onChange={(terms) => onFilters({ terms })} />
        <Facet
          name="My list"
          options={options.tracking}
          selected={filters.tracking}
          onChange={(tracking) => onFilters({ tracking: tracking as Filters['tracking'] })}
        />
        {(section === 'open' || filters.paid) && (
          <button
            type="button"
            aria-pressed={filters.paid}
            onClick={() => onFilters({ paid: !filters.paid })}
            className={pill(filters.paid)}
          >
            Pay listed
          </button>
        )}

        {isFiltered && (
          <button
            type="button"
            onClick={() => onFilters(NO_FILTERS)}
            className="h-8 shrink-0 rounded-md px-2 text-[13px] text-ink-2 hover:text-ink"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 max-sm:w-full max-sm:justify-between sm:ml-auto">
        <span role="status" data-count className="text-[13px] text-ink-3">
          <span className="figures text-xs text-ink-2">{shown}</span> {shown === 1 ? 'role' : 'roles'}
          {closed > 0 && `, ${closed} closed`}
        </span>
        <Menu
          name="Sort by"
          active={false}
          alignEnd
          label={
            <>
              <ArrowDownWideNarrow size={14} className="text-ink-3" aria-hidden />
              {SORTS[section][sort]}
            </>
          }
        >
          {(close) =>
            Object.entries(SORTS[section]).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={sort === value}
                onClick={() => {
                  onSort(value as Sort)
                  close()
                }}
                className="flex h-8 w-full items-center justify-between rounded-md px-2 text-[13px] hover:bg-raised max-sm:h-10"
              >
                {label}
                {sort === value && <Check size={14} aria-hidden />}
              </button>
            ))
          }
        </Menu>
      </div>
    </div>
  )
}

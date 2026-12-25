import { Moon, RefreshCw, Search, Sun, Table2, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface HeaderProps {
  query: string
  onQuery: (query: string) => void
  loading: boolean
  onRefresh: () => void
  onOpenSetup: () => void
  isDark: boolean
  onToggleTheme: () => void
}

/** A ladder with its first rung filled in. */
function Logo() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <path d="M4.75 1.75v16.5M15.25 1.75v16.5M4.75 6h10.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4.75 10.5h10.5v4H4.75z" fill="currentColor" />
    </svg>
  )
}

interface IconButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}

function IconButton({ label, onClick, disabled, children }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-8 place-items-center rounded-md text-ink-2 hover:bg-raised hover:text-ink"
    >
      {children}
    </button>
  )
}

export function Header({ query, onQuery, loading, onRefresh, onOpenSetup, isDark, onToggleTheme }: HeaderProps) {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, [role=dialog]')
      const isShortcut = (event.key === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)
      if (!isShortcut) return
      event.preventDefault()
      input.current?.focus()
      input.current?.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="glass sticky top-0 z-30 border-b border-line">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 md:h-14 md:py-0">
        <div className="flex h-8 items-center gap-2">
          <Logo />
          <span className="text-[15px] font-semibold tracking-[-0.02em]">Rung</span>
        </div>

        <label className="relative order-last flex w-full items-center md:order-none md:ml-auto md:w-80">
          <span className="sr-only">Search roles</span>
          <Search size={14} className="pointer-events-none absolute left-2.5 text-ink-3" aria-hidden />
          <input
            ref={input}
            type="text"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              if (query) onQuery('')
              else event.currentTarget.blur()
            }}
            placeholder="Search company, role, city or notes"
            className="h-9 w-full rounded-md border border-line bg-surface pr-9 pl-8 text-[16px] outline-none placeholder:text-ink-3 hover:border-line-strong focus:border-ink-3 md:h-8 md:text-[13px]"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                onQuery('')
                input.current?.focus()
              }}
              className="absolute right-1 grid size-6 place-items-center rounded text-ink-3 hover:text-ink"
            >
              <X size={14} aria-hidden />
            </button>
          ) : (
            <kbd className="figures absolute right-2 hidden rounded border border-line px-1.5 text-[11px] text-ink-3 md:block">/</kbd>
          )}
        </label>

        <div className="ml-auto flex items-center md:ml-0">
          <IconButton label="Refresh from the sheet" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden />
          </IconButton>
          <IconButton label="Sheet settings" onClick={onOpenSetup}>
            <Table2 size={15} aria-hidden />
          </IconButton>
          <IconButton label={isDark ? 'Use light theme' : 'Use dark theme'} onClick={onToggleTheme}>
            {isDark ? <Moon size={15} aria-hidden /> : <Sun size={15} aria-hidden />}
          </IconButton>
        </div>
      </div>
    </header>
  )
}

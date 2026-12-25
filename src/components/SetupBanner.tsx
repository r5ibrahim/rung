import { ArrowUpRight, X } from 'lucide-react'
import { useId, useState, type SubmitEvent } from 'react'
import { readSheetId, sheetUrl, type SheetError } from '../lib/sheet'
import { DEFAULT_SHEET_ID } from '../lib/types'

interface SetupBannerProps {
  error: SheetError | null
  loading: boolean
  sheetId: string
  isSample: boolean
  onRetry: () => void
  onSample: () => void
  onSheet: (id: string) => void
  onDismiss: () => void
}

const PRIVATE_STEPS = [
  'Open the sheet and select Share.',
  'Under General access, change Restricted to Anyone with the link, and leave the role as Viewer.',
  'Come back here and try again.',
]

function describe(error: SheetError | null): { title: string; body: string } {
  switch (error?.kind) {
    case 'private':
      return {
        title: 'Your sheet is private',
        body: 'Google returned a sign-in page instead of the listings. This site reads the sheet without an account, so link sharing has to be on. Anyone with the link will then be able to view it.',
      }
    case 'network':
      return {
        title: 'Google Sheets could not be reached',
        body: 'Check your connection and try again. If it keeps happening, an ad blocker may be stopping requests to docs.google.com, or the sheet may be private.',
      }
    case 'format':
      return {
        title: 'This sheet has a different layout',
        body: 'None of its tabs has the expected header row with Company and Role. Use the Intern Radar sheet or a copy of it.',
      }
    default:
      return { title: 'Sheet settings', body: 'Listings are read live from this Google Sheet each time you open or refresh the page.' }
  }
}

const SECONDARY =
  'inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong px-3 text-[13px] font-medium whitespace-nowrap hover:bg-raised'

export function SetupBanner(props: SetupBannerProps) {
  const { error, loading, sheetId, isSample, onRetry, onSample, onSheet, onDismiss } = props
  const { title, body } = describe(error)
  const [draft, setDraft] = useState('')
  const [isInvalid, setIsInvalid] = useState(false)
  const inputId = useId()

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    const id = readSheetId(draft)
    setIsInvalid(!id)
    if (!id) return
    setDraft('')
    onSheet(id)
  }

  return (
    <section aria-label="Sheet setup" className="relative rounded-lg border border-line-strong bg-surface p-5 sm:p-6">
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDismiss}
        className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-ink-3 hover:bg-raised hover:text-ink"
      >
        <X size={16} aria-hidden />
      </button>
      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h2 className="pr-10 text-base font-semibold tracking-[-0.015em]">{title}</h2>
          <p className="mt-1 max-w-[64ch] text-ink-2">{body}</p>
          {error?.kind === 'private' && (
            <ol className="mt-4 max-w-[64ch] list-decimal space-y-1.5 pl-5 marker:text-ink-3">
              {PRIVATE_STEPS.map((step) => (
                <li key={step} className="pl-1.5">
                  {step}
                </li>
              ))}
            </ol>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={sheetUrl(sheetId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md bg-ink px-3 text-[13px] font-medium text-bg hover:opacity-90"
            >
              Open the sheet
              <ArrowUpRight size={14} aria-hidden />
            </a>
            <button type="button" onClick={onRetry} disabled={loading} className={SECONDARY}>
              {loading ? 'Checking…' : 'Try again'}
            </button>
          </div>
        </div>

        <div className="space-y-5 lg:border-l lg:border-line lg:pl-8">
          {!isSample && (
            <div>
              <h3 className="font-medium">Look around first</h3>
              <p className="mt-0.5 mb-2.5 text-[13px] text-ink-2">Fill the page with made-up listings to see how it works.</p>
              <button type="button" onClick={onSample} className={SECONDARY}>
                Preview with sample data
              </button>
            </div>
          )}
          <form onSubmit={submit} noValidate>
            <label htmlFor={inputId} className="font-medium">
              Use a copy of the sheet
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id={inputId}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value)
                  setIsInvalid(false)
                }}
                aria-invalid={isInvalid}
                aria-describedby={`${inputId}-hint`}
                placeholder="Sheet link or ID"
                className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-2.5 text-[16px] outline-none placeholder:text-ink-3 focus:border-ink-3 sm:text-[13px]"
              />
              <button type="submit" className={SECONDARY}>
                Load
              </button>
            </div>
            <p id={`${inputId}-hint`} className={`mt-2 text-[13px] ${isInvalid ? 'text-urgent' : 'text-ink-3'}`}>
              {isInvalid ? 'That isn’t a Google Sheets link or ID.' : 'It needs the same tabs and columns.'}
              {sheetId !== DEFAULT_SHEET_ID && (
                <button type="button" onClick={() => onSheet(DEFAULT_SHEET_ID)} className="ml-2 text-ink underline underline-offset-4">
                  Go back to the original sheet
                </button>
              )}
            </p>
          </form>
        </div>
      </div>
    </section>
  )
}

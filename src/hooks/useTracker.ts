import { useCallback, useEffect, useState } from 'react'
import type { Tracker } from '../lib/filter'
import { readStored, writeStored } from '../lib/storage'

// The site's first name. Renaming the key would lose everyone's saved marks.
const KEY = 'intern-radar:tracker'

function readTracker(): Tracker {
  const stored = readStored<Partial<Tracker> | null>(KEY, null)
  return { saved: stored?.saved ?? {}, applied: stored?.applied ?? {} }
}

export function useTracker(): { tracker: Tracker; toggle: (list: keyof Tracker, id: string) => void } {
  const [tracker, setTracker] = useState(readTracker)

  useEffect(() => writeStored(KEY, tracker), [tracker])

  // Keep a second open tab from overwriting changes made in this one.
  useEffect(() => {
    function onStorage(event: StorageEvent): void {
      if (event.key === KEY) setTracker(readTracker())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggle = useCallback((list: keyof Tracker, id: string) => {
    setTracker((current) => {
      const next = { ...current[list] }
      if (id in next) delete next[id]
      else next[id] = new Date().toISOString()
      return { ...current, [list]: next }
    })
  }, [])

  return { tracker, toggle }
}

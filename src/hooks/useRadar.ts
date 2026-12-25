import { useCallback, useEffect, useRef, useState } from 'react'
import { sampleRadar } from '../lib/sample'
import { SheetError, loadRadar } from '../lib/sheet'
import { readStored, writeStored } from '../lib/storage'
import { DEFAULT_SHEET_ID, type RadarData } from '../lib/types'

const KEY = 'intern-radar:sheet'

interface RadarState {
  data: RadarData | null
  error: SheetError | null
  loading: boolean
  isSample: boolean
}

export interface Radar extends RadarState {
  sheetId: string
  refresh: () => void
  changeSheet: (id: string) => void
  showSample: () => void
}

export function useRadar(): Radar {
  const [sheetId, setSheetId] = useState(() => readStored(KEY, DEFAULT_SHEET_ID))
  const [state, setState] = useState<RadarState>({ data: null, error: null, loading: true, isSample: false })
  const latest = useRef(0)

  const load = useCallback(async (id: string) => {
    const request = ++latest.current
    setState((current) => ({ ...current, loading: true, error: null }))
    let next: Partial<RadarState>
    try {
      next = { data: await loadRadar(id), isSample: false }
    } catch (error) {
      // Whatever was already on screen stays there.
      next = { error: error instanceof SheetError ? error : new SheetError('format', String(error)) }
    }
    if (request === latest.current) setState((current) => ({ ...current, ...next, loading: false }))
  }, [])

  useEffect(() => void load(sheetId), [load, sheetId])

  function changeSheet(id: string): void {
    writeStored(KEY, id)
    if (id === sheetId) void load(id)
    else {
      setState((current) => ({ ...current, data: null, isSample: false }))
      setSheetId(id)
    }
  }

  function showSample(): void {
    latest.current++
    setState({ data: sampleRadar(), error: null, loading: false, isSample: true })
  }

  return { ...state, sheetId, refresh: () => void load(sheetId), changeSheet, showSample }
}

import { useState } from 'react'

/** index.html applies the stored theme before first paint, so the class is the source of truth. */
export function useTheme(): { isDark: boolean; toggleTheme: () => void } {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggleTheme(): void {
    const next = !isDark
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('intern-radar:theme', next ? 'dark' : 'light')
    } catch {
      // Not remembered when storage is blocked.
    }
    setIsDark(next)
  }

  return { isDark, toggleTheme }
}

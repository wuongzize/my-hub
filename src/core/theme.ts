import { useEffect, useSyncExternalStore } from 'react'
import type { ThemePreference } from '../schema'

/** 深色模式：偏好存在 localStorage（每台设备可不同），通过 <html data-theme> 切换 CSS 变量。 */
const KEY = 'my-hub:theme'
const listeners = new Set<() => void>()

export function getThemePref(): ThemePreference {
  const v = localStorage.getItem(KEY)
  return v === 'light' || v === 'dark' ? v : 'system'
}

export function setThemePref(pref: ThemePreference) {
  localStorage.setItem(KEY, pref)
  applyTheme()
  listeners.forEach((l) => l())
}

const media = () => window.matchMedia?.('(prefers-color-scheme: dark)')

export function applyTheme() {
  const pref = getThemePref()
  const dark = pref === 'dark' || (pref === 'system' && !!media()?.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1c201a' : '#f4efe2')
}

export function useThemePref(): ThemePreference {
  const pref = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    getThemePref,
  )
  useEffect(() => {
    const m = media()
    m?.addEventListener('change', applyTheme)
    return () => m?.removeEventListener('change', applyTheme)
  }, [])
  return pref
}

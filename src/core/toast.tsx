import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  message: string
  kind: 'info' | 'success' | 'warn' | 'error'
}

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** 在任何地方弹出提示（不需要 React context）。 */
export function toast(message: string, kind: Toast['kind'] = 'info', ms = 3000) {
  const t = { id: nextId++, message, kind }
  toasts = [...toasts, t]
  emit()
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id)
    emit()
  }, ms)
}

export function useToasts() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => toasts,
  )
}

export function Toaster() {
  const list = useToasts()
  return (
    <div className="toaster" role="status" aria-live="polite">
      {list.slice(-3).map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}

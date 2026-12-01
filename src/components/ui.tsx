import { useEffect, useRef, type ReactNode } from 'react'
import { Fox } from './Fox'

/** 共享 UI 小组件。模块请优先复用这里和 index.css 里的样式类，保持外观一致。 */

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function Card({ title, children, action }: { title?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card">
      {(title || action) && (
        <div className="card-head">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Tabs<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          className={value === o.value ? 'tab active' : 'tab'}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** 底部弹出（手机）/ 居中（电脑）的对话框 */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal?.()
  }, [])
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal-body">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn-icon" aria-label="关闭" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

/** 空状态：一只睡觉的小狐狸 + 文字 */
export function Empty({ children, fox = true, size = 130 }: { children: ReactNode; fox?: boolean; size?: number }) {
  if (!fox) return <p className="empty">{children}</p>
  return (
    <div className="empty-fox">
      <Fox pose="sleep" size={size} />
      <p>{children}</p>
    </div>
  )
}

export function ProgressBar({ ratio, warnRatio = 0.8 }: { ratio: number; warnRatio?: number }) {
  const cls = ratio > 1 ? 'over' : ratio >= warnRatio ? 'warn' : ''
  return (
    <div className={`progress ${cls}`} role="progressbar" aria-valuenow={Math.round(ratio * 100)}>
      <div style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
    </div>
  )
}

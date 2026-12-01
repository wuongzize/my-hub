import { useEffect, useRef } from 'react'
import { friendlyDate } from '../../core/dates'
import { heatmap, type Calendar } from './logic'

const CELL = 12
const GAP = 3
const STEP = CELL + GAP
const LEFT = 22
const TOP = 16

/** 深浅：用主题绿色和卡片底色混，深色模式自动跟着变 */
const LEVEL_FILL = [
  'var(--surface-2)',
  'color-mix(in srgb, var(--primary) 30%, var(--surface))',
  'color-mix(in srgb, var(--primary) 55%, var(--surface))',
  'color-mix(in srgb, var(--primary) 80%, var(--surface))',
  'var(--primary)',
]

export function Cell({ level, size = CELL, x = 0, y = 0, title }: { level: number; size?: number; x?: number; y?: number; title?: string }) {
  return (
    <rect x={x} y={y} width={size} height={size} rx={size / 4} style={{ fill: LEVEL_FILL[level], stroke: level ? 'var(--ink)' : 'var(--border)', strokeOpacity: level ? 0.35 : 1 }} strokeWidth={1}>
      {title && <title>{title}</title>}
    </rect>
  )
}

/** 近一年的提交热力图（像 GitHub 个人主页的绿格子）。手机上可横向滑动，默认滑到最右（最近）。 */
export function Heatmap({ calendar, today, selected, onSelect }: { calendar: Calendar; today: string; selected: string | null; onSelect: (date: string) => void }) {
  const { columns, months } = heatmap(calendar, today)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])
  const width = LEFT + columns.length * STEP + 14
  const height = TOP + 7 * STEP
  return (
    <div ref={scroller} className="heatmap-scroll" data-testid="heatmap">
      <svg width={width} height={height} role="img" aria-label="近一年提交热力图" style={{ display: 'block' }}>
        {months.map((m) => (
          <text key={m.col} x={LEFT + m.col * STEP} y={11} className="heatmap-label">
            {m.label}
          </text>
        ))}
        {['一', '三', '五'].map((d, i) => (
          <text key={d} x={0} y={TOP + (i * 2 + 1) * STEP - 3} className="heatmap-label">
            {d}
          </text>
        ))}
        {columns.map((col, w) =>
          col.map((c, d) =>
            c.future ? null : (
              <g key={c.date} onClick={() => onSelect(c.date)} style={{ cursor: 'pointer' }} data-date={c.date} data-count={c.count}>
                <Cell level={c.level} x={LEFT + w * STEP} y={TOP + d * STEP} title={`${friendlyDate(c.date, today)}：${c.count} 次`} />
                {(c.date === selected || (selected === null && c.date === today)) && (
                  <rect x={LEFT + w * STEP - 2} y={TOP + d * STEP - 2} width={CELL + 4} height={CELL + 4} rx={4} fill="none" stroke="var(--accent)" strokeWidth={2} />
                )}
              </g>
            ),
          ),
        )}
      </svg>
    </div>
  )
}

export function Legend() {
  return (
    <span className="row small muted" style={{ gap: 4 }}>
      少
      <svg width={5 * 15} height={12} aria-hidden>
        {[0, 1, 2, 3, 4].map((l) => (
          <Cell key={l} level={l} size={11} x={l * 15 + 0.5} y={0.5} />
        ))}
      </svg>
      多
    </span>
  )
}

/**
 * 类别图标：手绘风线条 SVG（跟 src/components/icons.tsx 同一种笔触）。
 * 类别文档的 `icon` 存的是这里的 key（例如 'food'）；不认识的值（旧资料、自己打的 emoji）就原样当文字显示。
 */
import type { ReactNode } from 'react'

export const CATEGORY_ICONS: Record<string, { label: string; d: ReactNode }> = {
  food: {
    label: '餐饮',
    d: (
      <>
        <path d="M4 12 Q12 12.6 20 12 Q19.4 18.6 12 19.4 Q4.6 18.6 4 12 Z" />
        <path d="M14 3.5 L9.6 10.4 M17.6 4.6 L12.2 10.6" />
      </>
    ),
  },
  coffee: {
    label: '咖啡',
    d: (
      <>
        <path d="M5 9 L16.5 9.1 L15.8 17 Q15.5 19.5 13 19.5 L8.5 19.5 Q6 19.5 5.7 17 Z" />
        <path d="M16.4 11 Q20 10.8 19.6 13.6 Q19.2 15.6 16 15.4" />
        <path d="M8.6 3.8 Q7.6 5.2 8.7 6.6 M12.2 3.6 Q11.2 5 12.3 6.4" />
      </>
    ),
  },
  transport: {
    label: '交通',
    d: (
      <>
        <path d="M5.5 4.5 Q12 3.8 18.5 4.6 L18.6 17 L5.4 17.1 Z" />
        <path d="M5.6 11 Q12 11.5 18.5 10.9 M8 17.2 L8 19.6 M16 17.2 L16 19.6" />
        <path d="M8.4 14 L8.5 14 M15.6 14 L15.7 14" strokeWidth={2.8} />
      </>
    ),
  },
  travel: {
    label: '旅行',
    d: (
      <>
        <path d="M3.5 11.5 L20.5 4 L15.5 20 L11.5 13.5 Z" />
        <path d="M11.5 13.5 L20.4 4.1" />
      </>
    ),
  },
  shopping: {
    label: '购物',
    d: (
      <>
        <path d="M5 8 Q12 7.6 19 8.1 L18.2 20 L5.8 20 Z" />
        <path d="M9 10.5 L9 6.5 Q9 3.8 12 3.8 Q15 3.8 15 6.5 L15 10.5" />
      </>
    ),
  },
  fun: {
    label: '娱乐',
    d: (
      <>
        <path d="M6.5 8 Q12 7 17.5 8 Q21 8.6 20.6 14.5 Q20.2 18.6 17.6 17.4 L15 15 L9 15 L6.4 17.4 Q3.8 18.6 3.4 14.5 Q3 8.6 6.5 8 Z" />
        <path d="M8 10.5 L8 13.5 M6.5 12 L9.5 12" />
        <path d="M15.5 11 L15.6 11 M17.3 12.8 L17.4 12.8" strokeWidth={2.6} />
      </>
    ),
  },
  bills: {
    label: '账单',
    d: (
      <>
        <path d="M6 3.6 L18 3.8 L17.8 20.4 L15.7 19 L13.7 20.4 L11.7 19 L9.7 20.4 L7.7 19 L6 20.2 Z" />
        <path d="M9 8 L15 8 M9 11.5 L15 11.5 M9 15 L12.5 15" />
      </>
    ),
  },
  study: {
    label: '学业',
    d: <path d="M12 6.5 Q8 4.4 3.8 5.4 L3.9 18.4 Q8 17.4 12 19.4 Q16 17.4 20.1 18.4 L20.2 5.4 Q16 4.4 12 6.5 Z M12 6.5 L12 19.3" />,
  },
  home: {
    label: '居家',
    d: <path d="M4 11 L12 4.5 L20 11 M6 9.5 L6.1 19.5 L18 19.4 L17.9 9.5 M10 19.4 L10 14.5 L14 14.5 L14 19.4" />,
  },
  health: {
    label: '医疗',
    d: (
      <>
        <path d="M12 19.5 Q4 14.2 4.2 9.3 Q4.4 5.6 8 5.4 Q10.6 5.4 12 8 Q13.4 5.4 16 5.4 Q19.6 5.6 19.8 9.3 Q20 14.2 12 19.5 Z" />
        <path d="M12 10 L12 14.4 M9.8 12.2 L14.2 12.2" />
      </>
    ),
  },
  phone: {
    label: '通讯',
    d: <path d="M7.5 3.5 L16.5 3.5 Q17.6 3.5 17.6 4.6 L17.6 19.4 Q17.6 20.5 16.5 20.5 L7.5 20.5 Q6.4 20.5 6.4 19.4 L6.4 4.6 Q6.4 3.5 7.5 3.5 Z M10.5 17.6 L13.5 17.6" />,
  },
  gift: {
    label: '礼物',
    d: (
      <>
        <path d="M4.5 10 L19.5 10 L19.5 13 L4.5 13 Z M6 13 L6 20 L18 20 L18 13 M12 10 L12 20" />
        <path d="M12 10 Q8 4.5 6.5 7 Q5.6 9 12 10 Q18.4 9 17.5 7 Q16 4.5 12 10" />
      </>
    ),
  },
  pet: {
    label: '宠物',
    d: (
      <>
        <path d="M12 12.6 Q16.6 13 16.8 17 Q16.6 19.6 12 19 Q7.4 19.6 7.2 17 Q7.4 13 12 12.6 Z" />
        <ellipse cx="6" cy="10.4" rx="1.6" ry="2.1" />
        <ellipse cx="9.6" cy="6.8" rx="1.6" ry="2.2" />
        <ellipse cx="14.4" cy="6.8" rx="1.6" ry="2.2" />
        <ellipse cx="18" cy="10.4" rx="1.6" ry="2.1" />
      </>
    ),
  },
  plant: {
    label: '生活',
    d: <path d="M5 19 Q5 6 19 5 Q19 18 5 19 Z M5 19 L13 11" />,
  },
  other: {
    label: '其他',
    d: <path d="M4 8 L12 4 L20 8 L20 16.5 L12 20.5 L4 16.5 Z M4 8 L12 12 L20 8 M12 12 L12 20.5" />,
  },
  salary: {
    label: '薪水',
    d: <path d="M4 8.5 L20 8.5 L19.8 19 L4.2 19 Z M9 8.5 L9 6 Q9 5 10 5 L14 5 Q15 5 15 6 L15 8.5 M4.1 13 Q12 14.6 19.9 13" />,
  },
  cash: {
    label: '现金',
    d: (
      <>
        <path d="M3.5 7 Q12 6.5 20.5 7 L20.5 17 Q12 17.5 3.5 17 Z" />
        <path d="M12 9.6 Q14.4 9.6 14.4 12 Q14.4 14.4 12 14.4 Q9.6 14.4 9.6 12 Q9.6 9.6 12 9.6 Z" />
        <path d="M6.5 10 L6.5 10.1 M17.5 14 L17.5 14.1" strokeWidth={2.6} />
      </>
    ),
  },
  sparkle: {
    label: '额外',
    d: <path d="M12 3.5 Q13 10 20 12 Q13 14 12 20.5 Q11 14 4 12 Q11 10 12 3.5 Z M18.5 3.5 L18.5 6.5 M17 5 L20 5" />,
  },
  tag: {
    label: '标签',
    d: (
      <>
        <path d="M3.8 12.3 L11.5 4.4 L19.4 4.5 L19.5 12.4 L11.7 20.2 Z" />
        <path d="M15.6 8.3 L15.7 8.3" strokeWidth={2.8} />
      </>
    ),
  },
}

export const DEFAULT_ICON = 'tag'

/** 类别图标。`icon` 是 CATEGORY_ICONS 的 key；否则（emoji 等）当文字显示。 */
export function CategoryIcon({ icon, size = 20, color }: { icon: string | undefined; size?: number; color?: string }) {
  const def = icon ? CATEGORY_ICONS[icon] : undefined
  if (!def) return <span aria-hidden>{icon || '❔'}</span>
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={color ?? 'currentColor'}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      {def.d}
    </svg>
  )
}

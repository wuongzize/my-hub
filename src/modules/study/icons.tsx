/** 学习模块的手绘线条图标（与 src/components/icons.tsx 同一种笔触） */
import type { ReactNode } from 'react'

const svg = (children: ReactNode, size = 24) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0 }}>
    {children}
  </svg>
)

/** 导航图标：一条提交线上长出一片叶子 */
export const StudyIcon = () =>
  svg(
    <>
      <path d="M7.2 3.6 L7.1 8.6 M7.1 12.4 L7.2 20.4" />
      <path d="M7.1 8.6 Q9 8.7 9 10.5 Q8.9 12.4 7.1 12.4 Q5.3 12.3 5.2 10.5 Q5.3 8.7 7.1 8.6 Z" />
      <path d="M7.2 17.6 Q7.6 14.6 11.4 14.2 Q13.6 14 14.6 12.2" />
      <path d="M14.6 12.2 Q14.4 6.6 20 5.2 Q20.6 10.6 14.6 12.2 Z" />
      <path d="M15.6 10.8 Q17 8.6 18.6 7.2" />
    </>,
  )

/** 火苗：连续天数 */
export const FlameIcon = ({ size = 20 }: { size?: number }) =>
  svg(
    <>
      <path d="M12 20.6 Q6.4 20.4 6.2 15.2 Q6.3 11.4 9.6 8.6 Q9.6 11 11 11.8 Q11 6.6 14.6 3.6 Q14.2 7.8 16.6 10.4 Q18 12.2 17.8 15 Q17.6 20.4 12 20.6 Z" />
      <path d="M12 20.4 Q9.6 20.2 9.6 17.6 Q9.8 15.4 12 14.2 Q14.4 15.4 14.4 17.6 Q14.3 20.2 12 20.4 Z" />
    </>,
    size,
  )

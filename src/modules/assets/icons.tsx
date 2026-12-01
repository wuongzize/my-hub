/** 资产模块的手绘线条图标（与 src/components/icons.tsx 同一种笔触） */
import type { ReactNode } from 'react'
import type { AssetKind } from '../../schema'

const svg = (children: ReactNode, size = 24, color = 'currentColor') => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0 }}>
    {children}
  </svg>
)

/** 导航图标：一叠硬币 */
export const AssetsIcon = () =>
  svg(
    <>
      <path d="M4.5 7.2 Q4.6 4.6 10 4.5 Q15.4 4.6 15.5 7.2 Q15.4 9.6 10 9.7 Q4.6 9.6 4.5 7.2 Z" />
      <path d="M4.5 7.4 L4.6 11.6 Q5 14 10 14.1 Q11.6 14 12.6 13.8 M15.5 7.4 L15.4 10" />
      <path d="M4.6 11.8 L4.6 16 Q5 18.4 10 18.5 Q11.4 18.4 12.4 18.2" />
      <path d="M12.6 13.8 Q12.8 11.4 16.4 11.3 Q20 11.4 20.1 13.8 Q20 16.2 16.4 16.3 Q12.8 16.2 12.6 13.8 Z" />
      <path d="M12.6 14 L12.6 17.6 Q13 19.9 16.4 19.9 Q19.8 19.9 20.1 17.6 L20.1 14" />
    </>,
  )

const KIND_PATHS: Record<AssetKind, ReactNode> = {
  bank: (
    <>
      <path d="M3.6 9.2 L12 4.2 L20.4 9.3 Z" />
      <path d="M6.2 10.6 L6.1 16.8 M10 10.6 L10.1 16.8 M14 10.6 L13.9 16.8 M17.8 10.6 L17.9 16.8" />
      <path d="M3.8 19.6 Q12 19.1 20.3 19.7" />
    </>
  ),
  cash: (
    <>
      <path d="M3.4 7 Q12 6.4 20.6 7.1 L20.5 17.1 Q12 17.7 3.5 17 Z" />
      <path d="M12 9.4 Q14.6 9.5 14.6 12 Q14.5 14.6 12 14.6 Q9.4 14.5 9.4 12 Q9.5 9.4 12 9.4 Z" />
      <path d="M6 9.8 L6 9.9 M18 14.2 L18 14.3" strokeWidth={2.6} />
    </>
  ),
  stock: (
    <>
      <path d="M4 4.5 L4.1 19.6 Q12 19.2 20.2 19.7" />
      <path d="M6.8 15.6 L10.4 11.6 L13.2 13.8 L18.6 7.4" />
      <path d="M15.4 7.1 L18.8 7.2 L18.7 10.4" />
    </>
  ),
  fund: (
    <>
      <path d="M5 11.6 Q5.6 6.6 12 6.4 Q18.4 6.6 19 11.8 Q19.2 15.6 16.4 17 L16.4 19.4 L13.8 19.4 L13.6 17.9 Q12 18.1 10.4 17.9 L10.2 19.4 L7.6 19.4 L7.6 17 Q5 15.6 5 11.6 Z" />
      <path d="M10 6.7 Q10.6 4.4 12.4 4.5 M9.6 9.6 Q12 8.9 14.4 9.6" />
      <path d="M19 11.2 L20.6 10.6" />
    </>
  ),
  ewallet: (
    <>
      <path d="M7 3.6 Q12 3.2 17 3.7 L17.1 20.3 Q12 20.8 6.9 20.3 Z" />
      <path d="M10.2 17.4 L13.8 17.4 M10 6.2 L14 6.2" />
    </>
  ),
  other: (
    <>
      <path d="M4.4 8.2 Q12 7.6 19.6 8.3 L19.3 19.6 Q12 20.1 4.7 19.6 Z" />
      <path d="M4.4 8.2 L7 4.4 Q12 4 17 4.4 L19.6 8.3 M9.6 11.6 Q12 12.4 14.4 11.6" />
    </>
  ),
  debt: (
    <>
      <path d="M3.4 6.4 Q12 5.8 20.6 6.5 L20.5 17.6 Q12 18.2 3.5 17.5 Z" />
      <path d="M3.5 10 Q12 10.6 20.5 9.9" strokeWidth={2.6} />
      <path d="M6.6 14.4 L10 14.4" />
    </>
  ),
}

export function KindIcon({ kind, size = 22 }: { kind: AssetKind; size?: number }) {
  return svg(KIND_PATHS[kind] ?? KIND_PATHS.other, size)
}

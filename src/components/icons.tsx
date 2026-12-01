/** 手绘风线条图标（stroke 跟随 currentColor） */
import type { SVGProps } from 'react'

const base: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 24 24',
  width: 24,
  height: 24,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const HomeIcon = () => (
  <svg {...base}>
    <path d="M3.5 11.2 L12 4 L20.6 11.4" />
    <path d="M5.6 9.8 L5.4 19.6 Q5.4 20.3 6.2 20.3 L17.9 20.2 Q18.6 20.2 18.6 19.5 L18.4 9.9" />
    <path d="M10 20.2 L10.1 14.6 Q12 13.7 14 14.7 L14 20.2" />
  </svg>
)

export const TodoIcon = () => (
  <svg {...base}>
    <path d="M5.2 4.3 Q12 3.6 18.9 4.4 Q19.7 12 19 19.6 Q12 20.4 5 19.7 Q4.3 12 5.2 4.3 Z" />
    <path d="M8.2 12.3 L11 15 L16.2 8.9" />
  </svg>
)

export const WalletIcon = () => (
  <svg {...base}>
    <path d="M4 7.4 Q4.2 5.6 6 5.5 L17.6 5.2 Q18.6 5.3 18.6 6.4 L18.7 8" />
    <path d="M3.9 7.6 L4.1 18.2 Q4.2 19.5 5.6 19.5 L19.3 19.4 Q20.4 19.3 20.3 18.2 L20.2 9.3 Q20.2 8.1 19 8.1 L5.2 8.2" />
    <path d="M16 13.8 L16.1 13.7" strokeWidth={3} />
  </svg>
)

export const GearIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="3.1" />
    <path d="M12 2.8 L12.3 5.2 M12 21.2 L11.8 18.8 M2.8 12 L5.2 11.8 M21.2 12 L18.8 12.2 M5.4 5.4 L7.2 7.1 M18.6 18.6 L16.9 16.8 M5.4 18.6 L7.1 16.9 M18.6 5.4 L16.8 7.2" />
    <path d="M12 6.4 Q16.9 6.2 17.6 12 Q17.5 17.6 12 17.6 Q6.4 17.7 6.4 12 Q6.5 6.5 12 6.4 Z" />
  </svg>
)

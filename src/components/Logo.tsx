/**
 * app 标志：暖橘圆角方块 + 2×2 小方格（「hub」= 各模块），左上那格打勾。
 * 颜色来自 CSS 变量，深浅色模式都适用；public/favicon.svg 是同一个图形（写死颜色）。
 */
export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="var(--primary)" stroke="var(--ink)" strokeWidth="2.5" />
      <g fill="var(--surface)">
        <rect x="14" y="14" width="16" height="16" rx="5" />
        <rect x="34" y="14" width="16" height="16" rx="5" opacity="0.8" />
        <rect x="14" y="34" width="16" height="16" rx="5" opacity="0.8" />
        <rect x="34" y="34" width="16" height="16" rx="8" />
      </g>
      <path d="M18 22.5 L21 25.5 L26.5 19" fill="none" stroke="var(--primary)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

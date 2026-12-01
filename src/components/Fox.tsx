/**
 * 白色小狐狸吉祥物（手绘简笔风）。纯 SVG，颜色跟随 CSS 变量，深色模式也好看。
 * pose: 'sit' 坐着（登录页、侧边栏）、'sleep' 睡觉（空状态）、'face' 只有头（头像、启动画面）
 */
import { useId } from 'react'

type Pose = 'sit' | 'sleep' | 'face'

const S = {
  line: 'var(--fox-line)',
  fur: 'var(--fox-fur)',
  ear: 'var(--fox-ear)',
  blush: 'var(--fox-blush)',
  tip: 'var(--fox-tip)',
}

function Head({ dx = 0, dy = 0, closed = false }: { dx?: number; dy?: number; closed?: boolean }) {
  return (
    <g transform={`translate(${dx} ${dy})`}>
      {/* 耳朵 */}
      <path d="M38 46 L31 13 Q46 19 54 36 Z" fill={S.fur} />
      <path d="M40 40 L36 21 Q45 25 49 34 Z" fill={S.ear} stroke="none" />
      <path d="M82 46 L89 13 Q74 19 66 36 Z" fill={S.fur} />
      <path d="M80 40 L84 21 Q75 25 71 34 Z" fill={S.ear} stroke="none" />
      {/* 脸 */}
      <path d="M28 54 Q30 38 45 34 Q60 31 75 34 Q90 38 92 54 Q93 64 84 72 Q73 82 60 86 Q47 82 36 72 Q27 64 28 54 Z" fill={S.fur} />
      {/* 脸颊白毛 */}
      <path d="M31 62 L25 66 L33 68" fill="none" />
      <path d="M89 62 L95 66 L87 68" fill="none" />
      {/* 腮红 */}
      <ellipse cx="41" cy="66" rx="5.5" ry="3.5" fill={S.blush} stroke="none" />
      <ellipse cx="79" cy="66" rx="5.5" ry="3.5" fill={S.blush} stroke="none" />
      {/* 眼睛 */}
      {closed ? (
        <>
          <path d="M44 56 Q48 60 52 56" fill="none" />
          <path d="M68 56 Q72 60 76 56" fill="none" />
        </>
      ) : (
        <>
          <ellipse cx="48" cy="56" rx="3" ry="3.8" fill={S.line} stroke="none" />
          <ellipse cx="72" cy="56" rx="3" ry="3.8" fill={S.line} stroke="none" />
          <circle cx="49" cy="54.6" r="1" fill={S.fur} stroke="none" />
          <circle cx="73" cy="54.6" r="1" fill={S.fur} stroke="none" />
        </>
      )}
      {/* 鼻子和嘴 */}
      <path d="M56.5 68 Q60 66.5 63.5 68 Q61.5 71.5 60 71.5 Q58.5 71.5 56.5 68 Z" fill={S.line} />
      <path d="M60 72 Q60 76 56.5 76.5 M60 72 Q60 76 63.5 76.5" fill="none" />
    </g>
  )
}

export function Fox({ pose = 'sit', size = 120, className, title }: { pose?: Pose; size?: number; className?: string; title?: string }) {
  const id = useId().replace(/:/g, '')
  const filter = `fox-sketch-${id}`
  const common = {
    stroke: S.line,
    strokeWidth: 2.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    filter: `url(#${filter})`,
  }
  const defs = (
    <defs>
      {/* 轻微抖动，让线条像手画的 */}
      <filter id={filter} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="2.2" />
      </filter>
    </defs>
  )
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true }

  if (pose === 'face') {
    return (
      <svg viewBox="18 6 84 86" width={size} height={size} className={className} {...a11y}>
        {defs}
        <g {...common}>
          <Head />
        </g>
      </svg>
    )
  }

  if (pose === 'sleep') {
    return (
      <svg viewBox="0 0 180 110" width={size} height={(size * 110) / 180} className={className} {...a11y}>
        {defs}
        <g {...common}>
          {/* 身体 */}
          <path d="M44 78 Q46 46 92 44 Q140 44 146 76 Q148 96 112 100 L70 100 Q42 98 44 78 Z" fill={S.fur} />
          {/* 尾巴绕到前面 */}
          <path d="M146 78 Q160 100 120 104 Q78 108 56 98 Q84 96 112 92 Q138 88 146 78 Z" fill={S.fur} />
          <path d="M66 100 Q60 98 56 98 Q64 104 74 104" fill={S.tip} />
          <g transform="translate(-6 30) scale(0.78)">
            <Head closed />
          </g>
        </g>
        <g fill={S.line} fontFamily="var(--font-hand)" fontWeight="700" stroke="none">
          <text x="112" y="34" fontSize="16">z</text>
          <text x="126" y="22" fontSize="12">z</text>
          <text x="137" y="13" fontSize="9">z</text>
        </g>
      </svg>
    )
  }

  // sit
  return (
    <svg viewBox="0 0 160 172" width={size} height={(size * 172) / 160} className={className} {...a11y}>
      {defs}
      <g {...common}>
        {/* 尾巴 */}
        <path d="M100 160 C140 162 158 128 148 98 C142 80 126 82 128 98 C130 118 120 138 96 146 Z" fill={S.fur} />
        <path d="M148 98 C142 80 126 82 128 98 C132 96 140 94 148 98 Z" fill={S.tip} />
        {/* 身体 */}
        <path d="M64 92 Q50 110 46 136 Q44 156 56 162 L104 162 Q116 156 114 136 Q110 110 96 92 Z" fill={S.fur} />
        {/* 胸前绒毛 */}
        <path d="M72 114 Q76 120 80 114 Q84 120 88 114" fill="none" />
        {/* 前爪 */}
        <path d="M66 162 Q66 150 72 140" fill="none" />
        <path d="M94 162 Q94 150 88 140" fill="none" />
        <Head dx={20} dy={14} />
      </g>
    </svg>
  )
}

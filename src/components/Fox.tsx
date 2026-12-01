/**
 * 吉祥物：白色 Q 版九尾狐（软萌水彩风）。纯 SVG，颜色来自 CSS 变量（--fox-*），深浅色模式都适用。
 * pose: 'sit' 坐着、九尾展开（登录页、侧边栏）
 *       'sleep' 闭眼趴着、尾巴当被子（空状态）
 *       'face' 只有头（头像、启动画面、app 图标）
 * decor: 周围飘花瓣和小星星
 */
import { useId } from 'react'

type Pose = 'sit' | 'sleep' | 'face'

const C = {
  line: 'var(--fox-line)',
  fur: 'var(--fox-fur)',
  shade: 'var(--fox-shade)',
  ear: 'var(--fox-ear)',
  blush: 'var(--fox-blush)',
  tip: 'var(--fox-tip)',
  eye: 'var(--fox-eye)',
  petal: 'var(--fox-petal)',
}

/** 一条蓬松的尾巴，根部在 (0,0)，向上（-y）延伸 */
const TAIL = 'M0 0 C-26 -14 -38 -52 -24 -84 C-18 -98 -4 -108 6 -104 C0 -96 4 -88 12 -80 C26 -64 30 -40 22 -22 C16 -10 8 -2 0 0 Z'

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-fur`} cx="50%" cy="38%" r="70%">
        <stop offset="55%" stopColor={C.fur} />
        <stop offset="100%" stopColor={C.shade} />
      </radialGradient>
      <linearGradient id={`${id}-tail`} x1="0" y1="0" x2="0" y2="-106" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={C.shade} />
        <stop offset="25%" stopColor={C.fur} />
        <stop offset="62%" stopColor={C.fur} />
        <stop offset="100%" stopColor={C.tip} />
      </linearGradient>
      <linearGradient id={`${id}-ear`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor={C.ear} stopOpacity="0.55" />
        <stop offset="100%" stopColor={C.ear} />
      </linearGradient>
    </defs>
  )
}

function Tails({ id, cx, cy, angles, scale = 1 }: { id: string; cx: number; cy: number; angles: number[]; scale?: number }) {
  return (
    <g>
      {angles.map((a, i) => (
        // 右边的尾巴镜像，让尾尖都往外卷
        <g key={i} transform={`translate(${cx} ${cy}) rotate(${a}) scale(${(a > 0 ? -1 : 1) * scale * (i % 2 ? 0.92 : 1)} ${scale * (i % 2 ? 0.92 : 1)})`}>
          <path d={TAIL} fill={`url(#${id}-tail)`} />
          {/* 毛流线 */}
          <path d="M-8 -30 Q-14 -50 -8 -68" fill="none" strokeWidth="1.2" opacity="0.45" />
        </g>
      ))}
    </g>
  )
}

function Head({ id, closed = false, x = 0, y = 0, s = 1 }: { id: string; closed?: boolean; x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* 耳朵 */}
      <path d="M68 66 C58 44 56 20 64 4 C80 12 98 32 104 52 Z" fill={`url(#${id}-fur)`} />
      <path d="M72 56 C66 40 66 24 70 14 C80 22 92 36 96 50 Z" fill={`url(#${id}-ear)`} stroke="none" />
      <path d="M172 66 C182 44 184 20 176 4 C160 12 142 32 136 52 Z" fill={`url(#${id}-fur)`} />
      <path d="M168 56 C174 40 174 24 170 14 C160 22 148 36 144 50 Z" fill={`url(#${id}-ear)`} stroke="none" />
      {/* 头：圆脸 + 两侧蓬蓬的脸颊毛 */}
      <path
        d="M64 92 C60 60 88 42 120 42 C152 42 180 60 176 92 C186 96 188 106 178 110 C184 116 178 122 170 120 C160 138 142 146 120 146 C98 146 80 138 70 120 C62 122 56 116 62 110 C52 106 54 96 64 92 Z"
        fill={`url(#${id}-fur)`}
      />
      {/* 额头的小火焰花纹（九尾狐的印记） */}
      <path d="M120 52 C114 60 115 67 120 71 C125 67 126 60 120 52 Z" fill={C.tip} stroke="none" />
      <path d="M111 60 C109 65 111 69 115 70 M129 60 C131 65 129 69 125 70" fill="none" stroke={C.tip} strokeWidth="2" />
      {/* 腮红 */}
      <ellipse cx="88" cy="112" rx="11" ry="6.5" fill={C.blush} stroke="none" opacity="0.7" />
      <ellipse cx="152" cy="112" rx="11" ry="6.5" fill={C.blush} stroke="none" opacity="0.7" />
      <path d="M83 113 L85 109 M88 113 L90 109 M93 113 L95 109 M147 113 L149 109 M152 113 L154 109 M157 113 L159 109" strokeWidth="1.3" opacity="0.5" />
      {/* 眼睛 */}
      {closed ? (
        <>
          <path d="M90 100 Q99 108 108 100" fill="none" strokeWidth="3" stroke={C.eye} />
          <path d="M132 100 Q141 108 150 100" fill="none" strokeWidth="3" stroke={C.eye} />
        </>
      ) : (
        <>
          <ellipse cx="99" cy="98" rx="10" ry="12" fill={C.eye} stroke="none" />
          <ellipse cx="141" cy="98" rx="10" ry="12" fill={C.eye} stroke="none" />
          <ellipse cx="99" cy="104" rx="6" ry="4" fill={C.tip} stroke="none" opacity="0.55" />
          <ellipse cx="141" cy="104" rx="6" ry="4" fill={C.tip} stroke="none" opacity="0.55" />
          <circle cx="95" cy="93" r="4.2" fill="#fff" stroke="none" />
          <circle cx="137" cy="93" r="4.2" fill="#fff" stroke="none" />
          <circle cx="103" cy="103" r="1.8" fill="#fff" stroke="none" />
          <circle cx="145" cy="103" r="1.8" fill="#fff" stroke="none" />
        </>
      )}
      {/* 鼻子和 ω 嘴 */}
      <path d="M117 111 Q120 109.5 123 111 Q121.5 114 120 114 Q118.5 114 117 111 Z" fill={C.ear} />
      <path d="M113 117 Q116.5 121 120 117 Q123.5 121 127 117" fill="none" strokeWidth="1.8" />
    </g>
  )
}

function Petals() {
  const petal = (x: number, y: number, r: number, s = 1) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} key={`${x}-${y}`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-5" rx="3.2" ry="5.2" transform={`rotate(${a})`} fill={C.petal} />
      ))}
      <circle r="1.8" fill={C.tip} />
    </g>
  )
  const sparkle = (x: number, y: number, s = 1) => (
    <path key={`s${x}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill={C.tip} opacity="0.8" />
  )
  return (
    <g stroke="none">
      {petal(22, 70, 10)}
      {petal(218, 52, -20, 0.8)}
      {petal(206, 196, 30, 1.1)}
      {petal(30, 190, -15, 0.85)}
      <ellipse cx="44" cy="30" rx="3" ry="5.5" transform="rotate(35 44 30)" fill={C.petal} />
      <ellipse cx="196" cy="118" rx="3" ry="5.5" transform="rotate(-40 196 118)" fill={C.petal} />
      {sparkle(58, 14, 0.9)}
      {sparkle(186, 22, 0.7)}
      {sparkle(14, 132, 0.7)}
      {sparkle(226, 150, 0.9)}
    </g>
  )
}

export function Fox({
  pose = 'sit',
  size = 120,
  decor = false,
  className,
  title,
}: {
  pose?: Pose
  size?: number
  decor?: boolean
  className?: string
  title?: string
}) {
  const id = 'fox' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  const stroke = { stroke: C.line, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

  if (pose === 'face') {
    return (
      <svg viewBox="50 0 140 150" width={size} height={size * (150 / 140)} className={className} {...a11y}>
        <Defs id={id} />
        <g {...stroke}>
          <Head id={id} />
        </g>
      </svg>
    )
  }

  if (pose === 'sleep') {
    return (
      <svg viewBox="0 20 290 200" width={size} height={size * (200 / 290)} className={className} {...a11y}>
        <Defs id={id} />
        <g {...stroke}>
          {/* 尾巴在身后往右上展开，像一床蓬松的被子 */}
          <Tails id={id} cx={150} cy={178} angles={[-14, 0, 13, 26, 39, 52, 65, 78, 91]} scale={0.95} />
          {/* 趴着的身体 */}
          <path d="M70 186 C64 156 96 142 140 144 C178 146 196 164 190 186 Z" fill={`url(#${id}-fur)`} />
          {/* 前爪 */}
          <ellipse cx="62" cy="184" rx="17" ry="9" fill={C.fur} />
          <ellipse cx="96" cy="186" rx="17" ry="9" fill={C.fur} />
          <Head id={id} closed x={4} y={84} s={0.66} />
        </g>
        <g fill={C.line} stroke="none" fontFamily="var(--font-hand)">
          <text x="118" y="88" fontSize="18">z</text>
          <text x="134" y="70" fontSize="14">z</text>
          <text x="147" y="56" fontSize="10">z</text>
        </g>
      </svg>
    )
  }

  // sit：九尾在身后展开成扇形
  return (
    <svg viewBox="-16 0 272 230" width={size} height={size * (230 / 272)} className={className} {...a11y}>
      <Defs id={id} />
      {decor && <Petals />}
      <g {...stroke}>
        <Tails id={id} cx={120} cy={196} angles={[-76, -57, -38, -19, 0, 19, 38, 57, 76]} scale={1.28} />
        {/* 身体 */}
        <path d="M84 150 C74 170 74 200 84 214 L156 214 C166 200 166 170 156 150 Z" fill={`url(#${id}-fur)`} />
        {/* 胸前蓬松的毛领 */}
        <path
          d="M86 146 C84 160 92 170 100 166 C102 176 112 180 120 172 C128 180 138 176 140 166 C148 170 156 160 154 146 Z"
          fill={C.fur}
        />
        {/* 前爪 */}
        <path d="M96 214 C92 202 96 190 104 190 C112 190 114 202 112 214" fill={C.fur} />
        <path d="M144 214 C148 202 144 190 136 190 C128 190 126 202 128 214" fill={C.fur} />
        <path d="M100 212 L100 208 M106 212 L106 208 M134 212 L134 208 M140 212 L140 208" strokeWidth="1.3" />
        <Head id={id} y={14} />
      </g>
    </svg>
  )
}

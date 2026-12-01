/**
 * 吉祥物：Q 版玳瑁小猫（软萌手绘风）。纯 SVG，颜色来自 CSS 变量（--cat-*），深浅色模式都适用。
 * 玳瑁 = 可可棕底 + 橘色斑块，脸是经典的「左橘右棕」分色脸。
 * pose: 'sit' 坐着、尾巴绕到脚边（登录页、侧边栏）
 *       'sleep' 闭眼趴着睡觉（空状态）
 *       'face' 只有头（头像、启动画面、app 图标）
 * decor: 周围飘花瓣和小星星
 */
import { useId } from 'react'

type Pose = 'sit' | 'sleep' | 'face'

const C = {
  line: 'var(--cat-line)',
  fur: 'var(--cat-fur)',
  ginger: 'var(--cat-ginger)',
  cream: 'var(--cat-cream)',
  ear: 'var(--cat-ear)',
  blush: 'var(--cat-blush)',
  eye: 'var(--cat-eye)',
  pupil: 'var(--cat-pupil)',
  petal: 'var(--cat-petal)',
}

// 头部形状（含两侧脸颊的小毛簇），坐标系与 face 的 viewBox 对应
const HEAD =
  'M62 96 C58 64 86 44 120 44 C154 44 182 64 178 96 C178 104 176 109 174 113 L183 117 L172 122 C162 140 144 148 120 148 C96 148 78 140 68 122 L57 117 L66 113 C64 109 62 104 62 96 Z'
const EAR_L = 'M66 74 C60 54 62 32 70 18 C84 22 98 34 106 48 Z'
const EAR_R = 'M174 74 C180 54 178 32 170 18 C156 22 142 34 134 48 Z'

function Head({ id, closed = false, x = 0, y = 0, s = 1 }: { id: string; closed?: boolean; x?: number; y?: number; s?: number }) {
  const patches = (
    <>
      <path
        d="M30 0 L112 0 C108 22 122 36 116 56 C110 74 124 86 118 100 C114 112 104 118 108 132 C110 142 104 152 100 160 L30 160 Z"
        fill={C.ginger}
      />
      <path d="M150 22 C164 18 176 30 172 42 C166 50 152 44 150 36 Z" fill={C.ginger} />
      <path d="M136 58 C146 52 160 58 158 68 C154 76 140 74 136 66 Z" fill={C.ginger} />
      <path d="M168 100 C176 96 184 104 180 114 C174 118 166 110 168 100 Z" fill={C.ginger} />
      <ellipse cx="82" cy="64" rx="7" ry="5" transform="rotate(-25 82 64)" fill={C.fur} />
      <ellipse cx="72" cy="122" rx="8" ry="5" fill={C.fur} />
    </>
  )
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <clipPath id={`${id}-ears`}>
          <path d={EAR_L} />
          <path d={EAR_R} />
        </clipPath>
        <clipPath id={`${id}-head`}>
          <path d={HEAD} />
        </clipPath>
      </defs>
      {/* 耳朵：底色 → 斑块 → 粉色内耳 → 描边（先画，头会盖住耳根） */}
      <path d={EAR_L} fill={C.fur} stroke="none" />
      <path d={EAR_R} fill={C.fur} stroke="none" />
      <g clipPath={`url(#${id}-ears)`} stroke="none">{patches}</g>
      <path d="M72 62 C68 48 69 36 73 28 C82 32 92 40 96 50 Z" fill={C.ear} stroke="none" opacity="0.9" />
      <path d="M168 62 C172 48 171 36 167 28 C158 32 148 40 144 50 Z" fill={C.ear} stroke="none" opacity="0.9" />
      <path d={EAR_L} fill="none" />
      <path d={EAR_R} fill="none" />
      {/* 头：可可棕底 + 玳瑁斑块（左半脸橘色）+ 米色嘴套 */}
      <path d={HEAD} fill={C.fur} stroke="none" />
      <g clipPath={`url(#${id}-head)`} stroke="none">
        {patches}
        <path d="M120 113 C112 108 100 110 99 119 C98 128 110 131 120 126 C130 131 142 128 141 119 C140 110 128 108 120 113 Z" fill={C.cream} opacity="0.92" />
      </g>
      <path d={HEAD} fill="none" />
      {/* 腮红 */}
      <ellipse cx="86" cy="116" rx="10" ry="6" fill={C.blush} stroke="none" opacity="0.75" />
      <ellipse cx="154" cy="116" rx="10" ry="6" fill={C.blush} stroke="none" opacity="0.75" />
      {/* 眼睛：琥珀色大眼 */}
      {closed ? (
        <>
          <path d="M88 99 Q98 107 108 99" fill="none" strokeWidth="3" stroke={C.pupil} />
          <path d="M132 99 Q142 107 152 99" fill="none" strokeWidth="3" stroke={C.cream} />
        </>
      ) : (
        <>
          <ellipse cx="98" cy="96" rx="11" ry="12.5" fill={C.eye} stroke={C.pupil} strokeWidth="1.6" />
          <ellipse cx="142" cy="96" rx="11" ry="12.5" fill={C.eye} stroke={C.pupil} strokeWidth="1.6" />
          <ellipse cx="98" cy="97" rx="6.5" ry="9" fill={C.pupil} stroke="none" />
          <ellipse cx="142" cy="97" rx="6.5" ry="9" fill={C.pupil} stroke="none" />
          <circle cx="94" cy="91" r="4" fill="#fff" stroke="none" />
          <circle cx="138" cy="91" r="4" fill="#fff" stroke="none" />
          <circle cx="102" cy="102" r="1.8" fill="#fff" stroke="none" />
          <circle cx="146" cy="102" r="1.8" fill="#fff" stroke="none" />
        </>
      )}
      {/* 鼻子和 ω 嘴 */}
      <path d="M116.5 112 Q120 110 123.5 112 Q122 115.5 120 115.5 Q118 115.5 116.5 112 Z" fill={C.ear} />
      <path d="M113 119 Q116.5 123 120 119 Q123.5 123 127 119" fill="none" strokeWidth="1.8" />
      {/* 胡须 */}
      <path d="M62 108 L44 104 M62 114 L42 115 M180 104 L198 100 M180 111 L200 111" fill="none" strokeWidth="1.5" opacity="0.8" />
    </g>
  )
}

/** 用「粗描边 + 细填色」画一条有轮廓的尾巴 */
function Tail({ d, width }: { d: string; width: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={C.line} strokeWidth={width + 4} />
      <path d={d} stroke={C.fur} strokeWidth={width} />
    </g>
  )
}

function Petals() {
  const petal = (x: number, y: number, r: number, s = 1) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} key={`${x}-${y}`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-5" rx="3.2" ry="5.2" transform={`rotate(${a})`} fill={C.petal} />
      ))}
      <circle r="1.8" fill={C.ginger} />
    </g>
  )
  const sparkle = (x: number, y: number, s = 1) => (
    <path key={`s${x}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill={C.ginger} opacity="0.8" />
  )
  return (
    <g stroke="none">
      {petal(58, 50, 10)}
      {petal(214, 38, -20, 0.8)}
      {petal(60, 190, -15, 0.85)}
      <ellipse cx="78" cy="18" rx="3" ry="5.5" transform="rotate(35 78 18)" fill={C.petal} />
      {sparkle(190, 12, 0.8)}
      {sparkle(54, 120, 0.7)}
      {sparkle(220, 90, 0.9)}
    </g>
  )
}

export function Cat({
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
  const id = 'cat' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  const stroke = { stroke: C.line, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

  if (pose === 'face') {
    return (
      <svg viewBox="40 8 160 146" width={size} height={size * (146 / 160)} className={className} {...a11y}>
        <g {...stroke}>
          <Head id={id} />
        </g>
      </svg>
    )
  }

  if (pose === 'sleep') {
    const body = 'M60 200 C52 166 90 136 150 136 C206 136 238 160 232 192 C228 206 214 210 196 210 L74 210 C66 210 62 206 60 200 Z'
    return (
      <svg viewBox="20 70 236 160" width={size} height={size * (160 / 236)} className={className} {...a11y}>
        <defs>
          <clipPath id={`${id}-body`}>
            <path d={body} />
          </clipPath>
        </defs>
        <g {...stroke}>
          {/* 趴着的身体（像一条面包） */}
          <path d={body} fill={C.fur} stroke="none" />
          <g clipPath={`url(#${id}-body)`} stroke="none">
            <path d="M150 130 C170 150 162 170 184 178 C204 184 214 168 240 170 L240 130 Z" fill={C.ginger} />
            <ellipse cx="122" cy="196" rx="20" ry="10" fill={C.ginger} />
          </g>
          <path d={body} fill="none" />
          {/* 尾巴从后面绕到前面 */}
          <Tail d="M226 186 C238 214 170 218 120 212" width={13} />
          <path d="M150 215 C162 216 172 215 182 213" fill="none" stroke={C.ginger} strokeWidth="9" strokeLinecap="round" />
          {/* 前爪 */}
          <ellipse cx="70" cy="206" rx="13" ry="8" fill={C.ginger} />
          <ellipse cx="100" cy="208" rx="13" ry="8" fill={C.fur} />
          <Head id={id} closed x={20} y={92} s={0.66} />
        </g>
        <g fill={C.line} stroke="none" fontFamily="var(--font-hand)">
          <text x="140" y="118" fontSize="18">z</text>
          <text x="156" y="100" fontSize="14">z</text>
          <text x="169" y="86" fontSize="10">z</text>
        </g>
      </svg>
    )
  }

  // sit：正面坐着，尾巴从右边绕到脚前
  const body = 'M90 146 C74 166 70 200 82 218 L158 218 C170 200 166 166 150 146 Z'
  return (
    <svg viewBox="36 0 196 232" width={size} height={size * (232 / 196)} className={className} {...a11y}>
      <defs>
        <clipPath id={`${id}-body`}>
          <path d={body} />
        </clipPath>
      </defs>
      {decor && <Petals />}
      <g {...stroke}>
        {/* 尾巴先画，在身体后面竖起来 */}
        <Tail d="M150 206 C186 210 204 190 198 160 C194 140 204 124 218 130" width={14} />
        <path d="M199 152 C197 142 202 132 212 129" fill="none" stroke={C.ginger} strokeWidth="10" strokeLinecap="round" />
        {/* 身体 */}
        <path d={body} fill={C.fur} stroke="none" />
        <g clipPath={`url(#${id}-body)`} stroke="none">
          <path d="M60 150 L116 150 C110 170 122 184 112 200 C106 212 112 220 108 230 L60 230 Z" fill={C.ginger} />
          <ellipse cx="146" cy="186" rx="9" ry="13" fill={C.ginger} />
          {/* 胸前米色小毛团 */}
          <path d="M104 150 C102 162 110 168 120 164 C130 168 138 162 136 150 Z" fill={C.cream} opacity="0.92" />
        </g>
        <path d={body} fill="none" />
        {/* 前爪 */}
        <ellipse cx="104" cy="216" rx="13" ry="8" fill={C.ginger} />
        <ellipse cx="136" cy="216" rx="13" ry="8" fill={C.fur} />
        <path d="M100 218 L100 214 M108 218 L108 214 M132 218 L132 214 M140 218 L140 214" strokeWidth="1.3" />
        <Head id={id} y={8} />
      </g>
    </svg>
  )
}

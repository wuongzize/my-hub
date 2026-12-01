import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Cat } from '../components/Cat'
import { GearIcon, HomeIcon } from '../components/icons'
import { modules } from '../modules/registry'

interface NavItem {
  to: string
  label: string
  Icon?: ComponentType
  emoji?: string
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

/** 手机：底部导航；宽屏（≥ 900px）：左侧边栏。纯 CSS 切换，见 index.css 的 .shell */
export function AppShell({ children }: { children: ReactNode }) {
  const online = useOnline()
  const items: NavItem[] = [
    { to: '/', label: '首页', Icon: HomeIcon },
    ...modules.map((m) => ({ to: m.path, label: m.title, Icon: m.NavIcon, emoji: m.icon })),
    { to: '/settings', label: '设置', Icon: GearIcon },
  ]
  return (
    <div className="shell">
      <nav className="nav" aria-label="主导航">
        <div className="nav-brand">
          <Cat pose="face" size={34} />
          my-hub
        </div>
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.to === '/'} className="nav-item">
            <span className="nav-icon" aria-hidden>
              {it.Icon ? <it.Icon /> : it.emoji}
            </span>
            <span className="nav-label">{it.label}</span>
          </NavLink>
        ))}
        <Cat pose="sit" size={110} className="nav-cat" />
      </nav>
      <main className="main">
        {!online && <div className="offline-banner">离线中 · 修改会在恢复网络后自动同步</div>}
        {children}
      </main>
    </div>
  )
}

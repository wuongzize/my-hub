import { Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Logo } from './components/Logo'
import { AuthProvider, useAuth } from './core/auth'
import { isConfigured } from './core/firebase'
import { Toaster } from './core/toast'
import { AppShell } from './layout/AppShell'
import { modules } from './modules/registry'
import { Home } from './pages/Home'
import { ConfigMissing, Login } from './pages/Login'
import { Settings } from './pages/Settings'

function Gate() {
  const { user, loading } = useAuth()
  if (!isConfigured) return <ConfigMissing />
  if (loading)
    return (
      <div className="splash">
        <Logo size={72} className="splash-logo" />
      </div>
    )
  if (!user) return <Login />
  return (
    <AppShell>
      <Suspense fallback={<div className="page muted">载入中…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          {modules.map((m) => (
            <Route key={m.id} path={`${m.path}/*`} element={<m.Page />} />
          ))}
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  )
}

/** HashRouter：GitHub Pages 没有服务端路由，用 #/ 路径最稳。 */
export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Gate />
      </HashRouter>
      <Toaster />
    </AuthProvider>
  )
}

import { useState } from 'react'
import { signInEmulatorTestUser, signInWithGoogle } from '../core/auth'
import { useEmulator } from '../core/firebase'

export function Login() {
  const [error, setError] = useState('')
  const run = (fn: () => Promise<void>) => () => fn().catch((e: Error) => setError(e.message))
  return (
    <div className="login">
      <div className="login-card">
        <div className="login-logo">🗂️</div>
        <h1>my-hub</h1>
        <p className="muted">个人管理 · 记账 · 待办</p>
        <button className="btn btn-primary btn-lg" onClick={run(signInWithGoogle)}>
          使用 Google 登录
        </button>
        {useEmulator && (
          <button className="btn btn-lg" onClick={run(() => signInEmulatorTestUser(localStorage.getItem('my-hub:e2e-email') ?? undefined))}>
            模拟器测试登录
          </button>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  )
}

export function ConfigMissing() {
  return (
    <div className="login">
      <div className="login-card">
        <h1>缺少 Firebase 配置</h1>
        <p className="muted">
          请复制 <code>.env.example</code> 为 <code>.env.local</code> 并填入 Firebase 配置，或用{' '}
          <code>npm run dev:emu</code> 连接本地模拟器。部署时请在 GitHub Secrets 设置 <code>VITE_FIREBASE_*</code>
          。详见 README。
        </p>
      </div>
    </div>
  )
}

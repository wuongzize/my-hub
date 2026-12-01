import { useState } from 'react'
import { Fox } from '../components/Fox'
import { signInEmulatorTestUser, signInWithGoogle } from '../core/auth'
import { useEmulator } from '../core/firebase'

export function Login() {
  const [error, setError] = useState('')
  const run = (fn: () => Promise<void>) => () => fn().catch((e: Error) => setError(e.message))
  return (
    <div className="login">
      <div className="login-card">
        <Fox pose="sit" size={170} className="login-fox" title="白色小狐狸" />
        <h1>my-hub</h1>
        <p className="muted" style={{ margin: 0 }}>小狐狸陪你记账、整理待办</p>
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
        <Fox pose="sleep" size={180} />
        <h1>缺少 Firebase 配置</h1>
        <p className="muted">
          请复制 <code>.env.example</code> 为 <code>.env.local</code> 并填入 Firebase 配置，或用{' '}
          <code>npm run dev:emu</code> 连接本地模拟器。正式环境的配置在 <code>.env.production</code>
          。详见 README。
        </p>
      </div>
    </div>
  )
}

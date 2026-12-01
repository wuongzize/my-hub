import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { auth, useEmulator } from './firebase'

interface AuthState {
  user: User | null
  loading: boolean
}

const AuthContext = createContext<AuthState>({ user: null, loading: true })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: auth.currentUser, loading: true })
  useEffect(() => onAuthStateChanged(auth, (user) => setState({ user, loading: false })), [])
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

/** 已登录页面里使用：返回当前用户 uid（AppShell 只在登录后渲染）。 */
export function useUid(): string {
  const { user } = useAuth()
  if (!user) throw new Error('useUid() 只能在登录后的页面使用')
  return user.uid
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(auth, provider)
  } catch (e) {
    const code = (e as { code?: string }).code
    // 某些手机浏览器 / 已安装的 PWA 会拦截弹窗，改用跳转
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider)
    } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
      throw e
    }
  }
}

/** 仅模拟器：不用弹窗，直接以一个假 Google 帐号登录（用于 e2e 测试和本地开发）。 */
export async function signInEmulatorTestUser(email = 'tester@example.com') {
  if (!useEmulator) throw new Error('只在模拟器模式可用')
  const sub = 'test-' + email.replace(/[^a-z0-9]/gi, '')
  const credential = GoogleAuthProvider.credential(JSON.stringify({ sub, email, email_verified: true, name: 'Tester' }))
  await signInWithCredential(auth, credential)
}

export function signOut() {
  return fbSignOut(auth)
}

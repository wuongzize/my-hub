import { useEffect, useState } from 'react'
import { COLLECTIONS, currentVersion, type PushDevice, type PushTopic } from '../schema'
import { putDoc, removeDoc, useDocument } from './db'
import { app, useEmulator } from './firebase'
import { toast } from './toast'

/**
 * 推送通知（Firebase Cloud Messaging）。
 * 这台设备打开某个提醒 → 取得 FCM token → 存到 users/{uid}/core_push_devices/{deviceId}；
 * 定时由 GitHub Action（.github/workflows/study-push.yml）读出 token 发送。
 * Service worker 里显示通知的代码在 public/push-sw.js。
 */

const DEVICE_KEY = 'my-hub:push-device'

export function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export function deviceLabel(ua = navigator.userAgent): string {
  const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : '设备'
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : ''
  return browser ? `${os} · ${browser}` : os
}

export type PushSupport = 'ok' | 'unsupported' | 'ios-install' | 'denied' | 'dev'

export function pushSupport(): PushSupport {
  const ios = /iPhone|iPad/.test(navigator.userAgent)
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  if (ios && !standalone) return 'ios-install'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  if (import.meta.env.DEV || useEmulator) return 'dev'
  return 'ok'
}

async function getFcmToken(): Promise<string> {
  const { getMessaging, getToken, isSupported } = await import('firebase/messaging')
  if (!(await isSupported())) throw new Error('这个浏览器不支持推送')
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Service worker 还没准备好，重新整理页面再试')), 10000)),
  ])
  return getToken(getMessaging(app), { serviceWorkerRegistration: reg })
}

function save(uid: string, existing: PushDevice | null, token: string, topics: PushTopic[]) {
  const now = Date.now()
  putDoc<PushDevice>(uid, COLLECTIONS.corePushDevices, {
    id: deviceId(),
    schemaVersion: currentVersion(COLLECTIONS.corePushDevices),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    token,
    topics,
    label: deviceLabel(),
    lastSentAt: existing?.lastSentAt ?? null,
    lastSentDate: existing?.lastSentDate ?? null,
  }).catch((e: Error) => toast(`保存失败：${e.message}`, 'error', 5000))
}

/** 打开这台设备的某个推送；会请求通知权限。成功返回 true。 */
export async function enablePush(uid: string, topic: PushTopic, existing: PushDevice | null): Promise<boolean> {
  const support = pushSupport()
  if (support === 'ios-install') return (toast('iPhone 要先「添加到主屏幕」，从主屏幕打开 my-hub 才能收推送', 'warn', 6000), false)
  if (support === 'unsupported') return (toast('这个浏览器不支持推送通知', 'warn', 5000), false)
  if (support === 'dev') return (toast('本地开发 / 模拟器模式不能收推送', 'warn', 4000), false)
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return (toast('没有通知权限：请在浏览器 / 系统设置里允许 my-hub 发通知', 'warn', 6000), false)
  try {
    const token = await getFcmToken()
    save(uid, existing, token, Array.from(new Set([...(existing?.topics ?? []), topic])))
    return true
  } catch (e) {
    console.error(e)
    toast(`开启推送失败：${(e as Error).message}`, 'error', 6000)
    return false
  }
}

export function disablePush(uid: string, topic: PushTopic, existing: PushDevice | null) {
  if (!existing) return
  const topics = existing.topics.filter((t) => t !== topic)
  if (topics.length) save(uid, existing, existing.token, topics)
  else removeDoc(uid, COLLECTIONS.corePushDevices, existing.id)
}

/** 这台设备的推送登记；打开 app 时顺便检查 token 有没有换（FCM token 偶尔会更新） */
export function usePushDevice(uid: string) {
  const [id] = useState(deviceId)
  const state = useDocument<PushDevice>(COLLECTIONS.corePushDevices, id)
  const existing = state.data
  useEffect(() => {
    if (!existing || pushSupport() !== 'ok' || Notification.permission !== 'granted') return
    let cancelled = false
    getFcmToken()
      .then((token) => {
        if (!cancelled && token !== existing.token) save(uid, existing, token, existing.topics)
      })
      .catch((e) => console.warn('刷新推送 token 失败', e))
    return () => {
      cancelled = true
    }
    // 只在打开时检查一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(existing), uid])
  return state
}

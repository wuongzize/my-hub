import type { BaseDoc } from './common'

/** 核心（非模块）设置，存在 users/{uid}/core_settings/app */
export const CORE_SETTINGS_VERSION = 1

export type ThemePreference = 'system' | 'light' | 'dark'

export interface CoreSettings extends BaseDoc {
  theme: ThemePreference
}

/** 推送用的设备（浏览器）登记，存在 users/{uid}/core_push_devices/{deviceId}。
 *  不进全局备份（token 只对那台设备有效）。由 GitHub Action（.github/workflows/study-push.yml）读取并发送。 */
export const CORE_PUSH_DEVICE_VERSION = 1

/** 推送主题 */
export type PushTopic = 'study-daily'

export interface PushDevice extends BaseDoc {
  /** FCM registration token */
  token: string
  topics: PushTopic[]
  /** 方便辨认是哪台设备 */
  label: string
  /** 上次成功发送（epoch ms），GitHub Action 写入；没发过为 null */
  lastSentAt: number | null
  /** 上次发送的本地日期，用来避免同一天重复发 */
  lastSentDate: string | null
}

import type { BaseDoc } from './common'

/** 核心（非模块）设置，存在 users/{uid}/core_settings/app */
export const CORE_SETTINGS_VERSION = 1

export type ThemePreference = 'system' | 'light' | 'dark'

export interface CoreSettings extends BaseDoc {
  theme: ThemePreference
}

import type { BaseDoc } from './common'

/**
 * 学习模块（moduleId: study）：看 GitHub 提交次数当作学习记录。
 * 提交数据每次从 GitHub 抓（只缓存在本机 localStorage），Firestore 只存设定。
 */

export const STUDY_SETTINGS_VERSION = 1

/** users/{uid}/study_settings/default */
export interface StudySettings extends BaseDoc {
  /** GitHub 用户名（login） */
  githubLogin: string
  /** 每周目标：有提交的天数（1..7） */
  weeklyGoalDays: number
}

export const STUDY_SETTINGS_DOC_ID = 'default'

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

// ---- 课程计划（学习进度）：每周完成几课、点一下标记完成 ----

export const STUDY_PLAN_VERSION = 1

export interface StudyLesson {
  /** 课程编号，例如 'L6'；同一计划内唯一，编辑清单时靠它保留完成状态 */
  code: string
  title: string
  /** 完成日期（本地 'YYYY-MM-DD'），未完成为 null */
  doneDate: string | null
  /** 点完成的时刻（epoch ms），未完成为 null */
  doneAt: number | null
}

/** users/{uid}/study_plans/{id}。默认计划 id：'linux' */
export interface StudyPlan extends BaseDoc {
  name: string
  /** 每周（周一到周日）目标完成几课 */
  weeklyGoal: number
  /** 按学习顺序排列 */
  lessons: StudyLesson[]
  order: number
  archived: boolean
}

export const DEFAULT_STUDY_PLAN_ID = 'linux'

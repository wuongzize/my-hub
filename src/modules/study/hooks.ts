import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { useUid } from '../../core/auth'
import { seedDocs, useCollection, useDocument } from '../../core/db'
import { COLLECTIONS, DEFAULT_STUDY_PLAN_ID, STUDY_SETTINGS_DOC_ID, type StudyPlan, type StudySettings } from '../../schema'
import { DEFAULT_PLAN_GOAL, activePlan, defaultLinuxLessons } from './plan'
import {
  DEFAULT_GITHUB_LOGIN,
  DEFAULT_WEEKLY_GOAL,
  calendarFromCommits,
  commitsUrl,
  contribUrl,
  isStale,
  parseCommitSearch,
  parseContributions,
  type Activity,
} from './logic'

export function useStudySettings() {
  const s = useDocument<StudySettings>(COLLECTIONS.studySettings, STUDY_SETTINGS_DOC_ID)
  return {
    ...s,
    login: s.data?.githubLogin || DEFAULT_GITHUB_LOGIN,
    weeklyGoal: s.data?.weeklyGoalDays ?? DEFAULT_WEEKLY_GOAL,
  }
}

/** 当前的课程计划（第一个未封存的）。服务器确认没有任何计划时，建立默认的 Linux 计划。 */
export function useStudyPlan() {
  const uid = useUid()
  const state = useCollection<StudyPlan>(COLLECTIONS.studyPlans)
  const needsSeed = !state.loading && !state.fromCache && state.data.length === 0
  useEffect(() => {
    if (!needsSeed) return
    seedDocs<StudyPlan>(uid, COLLECTIONS.studyPlans, [
      { id: DEFAULT_STUDY_PLAN_ID, name: 'Linux 计划', weeklyGoal: DEFAULT_PLAN_GOAL, lessons: defaultLinuxLessons(), order: 0, archived: false },
    ])
  }, [needsSeed, uid])
  const plan = activePlan(state.data)
  return { plan, loading: state.loading || (needsSeed && !plan) }
}

// ---- GitHub 数据：抓下来只缓存在本机（localStorage），首页卡片和页面共用同一份 ----

const cacheKey = (login: string) => `my-hub:study:${login.toLowerCase()}`

interface ActivityState {
  data: Activity | null
  loading: boolean
  error: string | null
}

const states = new Map<string, ActivityState>()
const listeners = new Set<() => void>()
const inflight = new Map<string, Promise<void>>()

function readCache(login: string): Activity | null {
  try {
    const raw = localStorage.getItem(cacheKey(login))
    return raw ? (JSON.parse(raw) as Activity) : null
  } catch {
    return null
  }
}

function getState(login: string): ActivityState {
  let s = states.get(login)
  if (!s) {
    s = { data: readCache(login), loading: false, error: null }
    states.set(login, s)
  }
  return s
}

function setState(login: string, patch: Partial<ActivityState>) {
  states.set(login, { ...getState(login), ...patch })
  listeners.forEach((l) => l())
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: url.includes('api.github.com') ? { Accept: 'application/vnd.github+json' } : {} })
  if (!res.ok) throw new Error(res.status === 403 || res.status === 429 ? 'GitHub 请求太频繁，等几分钟再试' : `HTTP ${res.status}`)
  return res.json()
}

/** 两个来源一起抓：贡献图（热力图主来源）+ 提交搜索（最近提交；贡献图失败时的备用） */
export async function fetchActivity(login: string): Promise<Activity> {
  const [contrib, search] = await Promise.allSettled([getJson(contribUrl(login)), getJson(commitsUrl(login))])
  const calendar = contrib.status === 'fulfilled' ? parseContributions(contrib.value) : null
  const commits = search.status === 'fulfilled' ? parseCommitSearch(search.value) : null
  if (!calendar && !commits) {
    const reason = [contrib, search].find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined
    throw new Error((reason?.reason as Error)?.message ?? '抓不到数据')
  }
  return {
    login,
    calendar: calendar ?? calendarFromCommits(commits ?? []),
    source: calendar ? 'contrib' : 'commits',
    commits: commits ?? [],
    fetchedAt: Date.now(),
  }
}

export function refreshActivity(login: string): Promise<void> {
  const running = inflight.get(login)
  if (running) return running
  setState(login, { loading: true, error: null })
  const p = fetchActivity(login)
    .then((data) => {
      try {
        localStorage.setItem(cacheKey(login), JSON.stringify(data))
      } catch {
        // 存不下就算了，下次再抓
      }
      setState(login, { data, loading: false })
    })
    .catch((e: Error) => setState(login, { loading: false, error: e.message }))
    .finally(() => inflight.delete(login))
  inflight.set(login, p)
  return p
}

/** 读 GitHub 活动：先显示本机缓存，超过 30 分钟（且在线）就自动重新抓 */
export function useGithubActivity(login: string) {
  const state = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => getState(login),
  )
  const stale = isStale(state.data?.fetchedAt)
  useEffect(() => {
    if (stale && !state.error && navigator.onLine) refreshActivity(login)
  }, [login, stale, state.error])
  const refresh = useCallback(() => refreshActivity(login), [login])
  return { ...state, refresh }
}

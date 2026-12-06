/** 课程计划（学习进度）的纯函数：本周进度、是否落后、下一课、提醒文字、编辑清单。 */
import { addDays, parseDate } from '../../core/dates'
import type { StudyLesson, StudyPlan } from '../../schema'

export const DEFAULT_PLAN_GOAL = 4

/** 本周一（周一到周日为一周） */
export function weekStart(today: string): string {
  const dow = (parseDate(today).getDay() + 6) % 7 // 周一=0 … 周日=6
  return addDays(today, -dow)
}

/** 今天到这周为止「应该」完成几课。
 *  目标 4 课时：周一二 1、周三四 2、周五六 3、周日 4；其它目标按比例（无条件进位）。 */
export function expectedByToday(today: string, goal: number): number {
  if (goal <= 0) return 0
  const dow = (parseDate(today).getDay() + 6) % 7
  const step = dow === 6 ? 4 : Math.floor(dow / 2) + 1 // 1..4
  return Math.min(goal, Math.ceil((goal * step) / 4))
}

export function doneThisWeek(lessons: StudyLesson[], today: string): number {
  const start = weekStart(today)
  const end = addDays(start, 6)
  return lessons.filter((l) => l.doneDate && l.doneDate >= start && l.doneDate <= end).length
}

export function nextLesson(lessons: StudyLesson[]): StudyLesson | null {
  return lessons.find((l) => !l.doneDate) ?? null
}

/** 目前使用的计划：第一个未封存的（按 order） */
export function activePlan<T extends Pick<StudyPlan, 'archived' | 'order'>>(plans: T[]): T | null {
  return [...plans].filter((p) => !p.archived).sort((a, b) => a.order - b.order)[0] ?? null
}

export const lessonLabel = (l: StudyLesson) => (l.title ? `${l.code} – ${l.title}` : l.code)

export interface PlanProgress {
  done: number
  goal: number
  expected: number
  /** 落后几课（0 = 没落后） */
  behind: number
  next: StudyLesson | null
  totalDone: number
  total: number
}

export function planProgress(plan: Pick<StudyPlan, 'lessons' | 'weeklyGoal'>, today: string): PlanProgress {
  const done = doneThisWeek(plan.lessons, today)
  const expected = expectedByToday(today, plan.weeklyGoal)
  return {
    done,
    goal: plan.weeklyGoal,
    expected,
    behind: Math.max(0, expected - done),
    next: nextLesson(plan.lessons),
    totalDone: plan.lessons.filter((l) => l.doneDate).length,
    total: plan.lessons.length,
  }
}

/** 状态一句话：进度正常 ✅ / 落后 N 课 ⚠️ / 本周目标达成 🎉 */
export function statusText(p: PlanProgress): string {
  if (p.goal > 0 && p.done >= p.goal) return '本周目标达成 🎉'
  return p.behind ? `落后 ${p.behind} 课 ⚠️` : '进度正常 ✅'
}

/** 每天 18:30 推送的内容（GitHub Action 和 app 内预览共用） */
export function reminderMessage(plan: Pick<StudyPlan, 'name' | 'lessons' | 'weeklyGoal'>, today: string): { title: string; body: string } {
  const p = planProgress(plan, today)
  return {
    title: `${plan.name || '学习计划'} · 本周 ${p.done}/${p.goal} 课`,
    body: p.next ? `${statusText(p)}\n下一课：${lessonLabel(p.next)}` : '全部课程已完成 🎉',
  }
}

/** 点一下：未完成 → 今天完成；已完成 → 取消 */
export function toggleLesson(lessons: StudyLesson[], code: string, today: string, now: number): StudyLesson[] {
  return lessons.map((l) =>
    l.code !== code ? l : l.doneDate ? { ...l, doneDate: null, doneAt: null } : { ...l, doneDate: today, doneAt: now },
  )
}

export function setLessonDate(lessons: StudyLesson[], code: string, date: string, now: number): StudyLesson[] {
  return lessons.map((l) => (l.code === code ? { ...l, doneDate: date, doneAt: l.doneAt ?? now } : l))
}

// ---- 编辑清单：一行一课，「L6 – apt, nano, YAML/JSON」 ----

export function lessonsToText(lessons: StudyLesson[]): string {
  return lessons.map(lessonLabel).join('\n')
}

/** 解析清单文字。每行「编号 – 标题」（– - : ： 或空格分隔都行）；
 *  没写编号就自动编 L{行号}。同编号的旧课保留完成状态。 */
export function parseLessons(text: string, previous: StudyLesson[] = []): StudyLesson[] {
  const prev = new Map(previous.map((l) => [l.code.toUpperCase(), l]))
  const used = new Set<string>()
  const out: StudyLesson[] = []
  const lines = text.split('\n').map((s) => s.trim()).filter(Boolean)
  lines.forEach((line, i) => {
    const m = line.match(/^([A-Za-z]{0,3}\d+[A-Za-z]?)(?:\s*[–—\-:：.、]\s*|\s+|$)(.*)$/)
    let code = m ? m[1].toUpperCase() : `L${i + 1}`
    const title = (m ? m[2] : line).trim()
    if (/^\d/.test(code)) code = 'L' + code
    let unique = code
    for (let n = 2; used.has(unique); n++) unique = `${code}-${n}`
    used.add(unique)
    const old = prev.get(unique)
    out.push({ code: unique, title, doneDate: old?.doneDate ?? null, doneAt: old?.doneAt ?? null })
  })
  return out
}

/** 默认的 Linux 计划：只知道 L6 的标题，其它先用占位，可在「编辑课程」改 */
export function defaultLinuxLessons(): StudyLesson[] {
  return Array.from({ length: 12 }, (_, i) => ({
    code: `L${i + 1}`,
    title: i === 5 ? 'apt, nano, YAML/JSON' : '',
    doneDate: null,
    doneAt: null,
  }))
}

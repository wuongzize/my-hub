import { limit, orderBy, where } from 'firebase/firestore'
import { useEffect } from 'react'
import { useUid } from '../../core/auth'
import { createDoc, useCollection } from '../../core/db'
import { COLLECTIONS, type TodoProject, type TodoTask } from '../../schema'
import { DEFAULT_PROJECTS } from './defaults'

const C = COLLECTIONS

export function useProjects() {
  const uid = useUid()
  const state = useCollection<TodoProject>(C.todoProjects)
  const needsSeed = !state.loading && !state.fromCache && state.data.length === 0
  useEffect(() => {
    if (!needsSeed) return
    for (const { id, ...p } of DEFAULT_PROJECTS) createDoc<TodoProject>(uid, C.todoProjects, p, id)
  }, [needsSeed, uid])
  return { ...state, data: [...state.data].sort((a, b) => a.order - b.order) }
}

/** 所有未完成任务 */
export function useOpenTasks() {
  return useCollection<TodoTask>(C.todoTasks, [where('completed', '==', false)], 'open')
}

/** 最近完成的任务（按完成时间倒序） */
export function useCompletedTasks(max = 100) {
  return useCollection<TodoTask>(C.todoTasks, [where('completedAt', '>', 0), orderBy('completedAt', 'desc'), limit(max)], `done-${max}`)
}

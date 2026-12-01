import { createDoc, patchDoc, removeDoc } from '../../core/db'
import { COLLECTIONS, type NewDoc, type TodoProject, type TodoTask } from '../../schema'
import { completeTask } from './logic'

const C = COLLECTIONS

export function emptyTask(partial: Partial<NewDoc<TodoTask>> = {}): NewDoc<TodoTask> {
  return {
    title: '',
    notes: '',
    projectId: null,
    priority: 4,
    dueDate: null,
    dueTime: null,
    subtasks: [],
    recurrence: null,
    seriesId: null,
    reminders: [],
    completed: false,
    completedAt: null,
    ...partial,
  }
}

export const addTask = (uid: string, t: NewDoc<TodoTask>) => createDoc<TodoTask>(uid, C.todoTasks, t)
export const updateTask = (uid: string, id: string, patch: Partial<NewDoc<TodoTask>>) => patchDoc<TodoTask>(uid, C.todoTasks, id, patch)
export const deleteTask = (uid: string, id: string) => removeDoc(uid, C.todoTasks, id)

/** 勾选/取消勾选。重复任务完成时会自动建立下一次。返回下一次的截止日期（如有）。 */
export function toggleTask(uid: string, task: TodoTask): string | null {
  if (task.completed) {
    updateTask(uid, task.id, { completed: false, completedAt: null })
    return null
  }
  const { patch, next } = completeTask(task)
  updateTask(uid, task.id, patch)
  if (next) addTask(uid, next)
  return next?.dueDate ?? null
}

export const addProject = (uid: string, p: NewDoc<TodoProject>) => createDoc<TodoProject>(uid, C.todoProjects, p)
export const updateProject = (uid: string, id: string, patch: Partial<NewDoc<TodoProject>>) => patchDoc<TodoProject>(uid, C.todoProjects, id, patch)

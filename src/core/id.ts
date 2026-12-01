/** 本地小 id（子任务、提醒等嵌套对象用） */
export function shortId(): string {
  return Math.random().toString(36).slice(2, 10)
}

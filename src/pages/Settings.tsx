import { useRef, useState } from 'react'
import { Cat } from '../components/Cat'
import { Card, PageHeader } from '../components/ui'
import { signOut, useAuth, useUid } from '../core/auth'
import { backupCollections, exportAll, importAll, parseBackup } from '../core/backup'
import { downloadFile } from '../core/csv'
import { todayStr } from '../core/dates'
import { setThemePref, useThemePref } from '../core/theme'
import { toast } from '../core/toast'
import { modules } from '../modules/registry'
import type { ThemePreference } from '../schema'

const themes: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
]

export function Settings() {
  const { user } = useAuth()
  const uid = useUid()
  const theme = useThemePref()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const collections = backupCollections(modules.flatMap((m) => m.collections))

  async function doExport() {
    setBusy(true)
    try {
      const backup = await exportAll(uid, collections)
      downloadFile(`my-hub-backup-${todayStr()}.json`, JSON.stringify(backup, null, 2), 'application/json')
      const n = Object.values(backup.collections).reduce((s, d) => s + d.length, 0)
      toast(`已导出 ${n} 笔数据`, 'success')
    } catch (e) {
      toast('导出失败：' + (e as Error).message, 'error', 5000)
    } finally {
      setBusy(false)
    }
  }

  async function doImport(file: File) {
    setBusy(true)
    try {
      const { data, skipped, count } = parseBackup(await file.text(), collections)
      if (!confirm(`将导入 ${count} 笔数据。同 id 的现有数据会被覆盖，其它数据保留。继续？`)) return
      const n = await importAll(uid, data)
      toast(`已导入 ${n} 笔数据${skipped.length ? `（忽略未知集合：${skipped.join(', ')}）` : ''}`, 'success', 5000)
    } catch (e) {
      toast('导入失败：' + (e as Error).message, 'error', 6000)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="page">
      <PageHeader title="设置" />
      <Card title="外观">
        <div className="segmented" role="radiogroup" aria-label="主题">
          {themes.map((t) => (
            <button
              key={t.value}
              role="radio"
              aria-checked={theme === t.value}
              className={theme === t.value ? 'seg active' : 'seg'}
              onClick={() => setThemePref(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>
      <Card title="全局备份">
        <p className="muted small">把所有模块（{modules.map((m) => m.title).join('、')}）的数据导出成一个 JSON 文件，也可以从备份恢复。</p>
        <div className="row gap">
          <button className="btn btn-primary" disabled={busy} onClick={doExport}>
            导出 JSON
          </button>
          <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>
            从备份导入
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="backup-file"
            onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])}
          />
        </div>
      </Card>
      <Card title="帐号">
        <p className="small">{user?.email}</p>
        <button className="btn btn-danger" onClick={() => signOut()}>
          登出
        </button>
      </Card>
      <div className="empty-cat small">
        <Cat pose="sleep" size={120} />
        <p>my-hub · {__APP_VERSION__}</p>
      </div>
    </div>
  )
}

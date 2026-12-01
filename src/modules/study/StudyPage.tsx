import { useState } from 'react'
import { Card, Empty, Modal, PageHeader, ProgressBar } from '../../components/ui'
import { useUid } from '../../core/auth'
import { friendlyDate, parseDate, todayStr } from '../../core/dates'
import { saveStudySettings } from './actions'
import { Heatmap, Legend } from './Heatmap'
import { useGithubActivity, useStudySettings } from './hooks'
import { FlameIcon } from './icons'
import { ago, currentStreak, isValidLogin, longestStreak, todayMessage, totalSince, weekStats, weeklyTotals } from './logic'

export default function StudyPage() {
  const uid = useUid()
  const settings = useStudySettings()
  const { login, weeklyGoal } = settings
  const { data, loading, error, refresh } = useGithubActivity(login)
  const [selected, setSelected] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const today = todayStr()
  const cal = data?.calendar ?? {}
  const todayCount = cal[today] ?? 0
  const streak = currentStreak(cal, today)
  const week = weekStats(cal, today)
  const weeks = weeklyTotals(cal, today, 12)
  const maxWeek = Math.max(1, ...weeks.map((w) => w.count))
  const day = selected ?? today

  return (
    <div className="page">
      <PageHeader
        title="学习"
        actions={
          <>
            <button className="btn btn-sm" onClick={() => refresh()} disabled={loading}>
              {loading ? '更新中…' : '刷新'}
            </button>
            <button className="btn btn-sm" onClick={() => setSettingsOpen(true)}>
              设置
            </button>
          </>
        }
      />

      {error && (
        <div className="alert alert-warn small" role="alert">
          抓不到 GitHub 数据：{error}
          {data && '（先显示上次的数据）'}
        </div>
      )}

      {!data ? (
        <Card>{loading ? <p className="empty">正在从 GitHub 读取 {login} 的提交…</p> : <Empty>还没有数据，点「刷新」试试</Empty>}</Card>
      ) : (
        <>
          <Card title={<><FlameIcon size={22} /> 今天</>}>
            <p style={{ margin: 0, fontWeight: 700 }} data-testid="study-today">
              {todayMessage(todayCount, streak)}
            </p>
            <div className="stat-grid">
              <div className="stat">
                <div className="label">今天提交</div>
                <div className="value">{todayCount} 次</div>
              </div>
              <div className="stat">
                <div className="label">连续</div>
                <div className="value" data-testid="study-streak">
                  {streak} 天
                </div>
              </div>
              <div className="stat">
                <div className="label">最长连续</div>
                <div className="value">{longestStreak(cal)} 天</div>
              </div>
              <div className="stat">
                <div className="label">本周提交</div>
                <div className="value">{week.total} 次</div>
              </div>
              <div className="stat">
                <div className="label">近 30 天</div>
                <div className="value">{totalSince(cal, today, 30)} 次</div>
              </div>
              <div className="stat">
                <div className="label">近一年</div>
                <div className="value" data-testid="study-year">
                  {totalSince(cal, today, 365)} 次
                </div>
              </div>
            </div>
            <div>
              <div className="row between small" style={{ marginBottom: 4 }}>
                <span style={{ fontWeight: 700 }}>本周目标</span>
                <span className="muted" data-testid="study-week-goal">
                  {week.activeDays} / {weeklyGoal} 天
                </span>
              </div>
              <ProgressBar ratio={week.activeDays / weeklyGoal} warnRatio={2} />
            </div>
          </Card>

          <Card title="近一年" action={<Legend />}>
            <Heatmap calendar={cal} today={today} selected={selected} onSelect={setSelected} />
            <div className="small" data-testid="study-selected">
              <span style={{ fontWeight: 700 }}>{friendlyDate(day, today)}</span>
              <span className="muted">：{cal[day] ?? 0} 次提交</span>
            </div>
          </Card>

          <Card title="每周">
            <div className="week-bars" aria-label="最近 12 周每周提交次数">
              {weeks.map((w, i) => {
                const d = parseDate(w.week)
                return (
                  <div key={w.week} className="week-bar" title={`${d.getMonth() + 1}月${d.getDate()}日那周：${w.count} 次`}>
                    <span className="week-bar-num">{w.count || ''}</span>
                    <div className="week-bar-fill" style={{ height: `${(w.count / maxWeek) * 100}%`, opacity: i === weeks.length - 1 ? 1 : 0.75 }} />
                    <span className="week-bar-label">{i === weeks.length - 1 ? '本周' : `${d.getMonth() + 1}/${d.getDate()}`}</span>
                  </div>
                )
              })}
            </div>
          </Card>

          <Card title="最近提交">
            {data.commits.length ? (
              <ul className="list">
                {data.commits.slice(0, 15).map((c) => (
                  <li key={c.url + c.at} className="list-item">
                    <div className="tx-main">
                      <a href={c.url} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                        {c.message || '（没有说明）'}
                      </a>
                      <div className="small muted">
                        {c.repo.split('/')[1] ?? c.repo} · {ago(c.at)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>没有公开仓库的提交</Empty>
            )}
          </Card>

          <p className="small muted center" style={{ margin: 0 }}>
            GitHub：{login} · 更新于 {ago(data.fetchedAt)}
            <br />
            {data.source === 'contrib'
              ? '格子与次数同 GitHub 个人主页的贡献图；私有仓库要在 GitHub 打开「Private contributions」才会算进来'
              : '贡献图暂时读不到，改用公开仓库的提交来算'}
            。「最近提交」只列公开仓库。
          </p>
        </>
      )}

      {settingsOpen && (
        <SettingsModal
          initialLogin={login}
          initialGoal={weeklyGoal}
          onClose={() => setSettingsOpen(false)}
          onSave={(githubLogin, weeklyGoalDays) => {
            saveStudySettings(uid, settings.data, { githubLogin, weeklyGoalDays })
            setSettingsOpen(false)
          }}
        />
      )}
    </div>
  )
}

function SettingsModal({ initialLogin, initialGoal, onClose, onSave }: { initialLogin: string; initialGoal: number; onClose: () => void; onSave: (login: string, goal: number) => void }) {
  const [login, setLogin] = useState(initialLogin)
  const [goal, setGoal] = useState(initialGoal)
  const valid = isValidLogin(login.trim())
  return (
    <Modal title="学习设置" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onSave(login.trim(), goal)
        }}
      >
        <label className="field">
          GitHub 用户名
          <input className="input" value={login} onChange={(e) => setLogin(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        </label>
        {!valid && login.trim() !== '' && <span className="small error">用户名格式不对</span>}
        <div className="field">
          每周目标（有提交的天数）
          <div className="chips" role="radiogroup" aria-label="每周目标">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button type="button" key={n} role="radio" aria-checked={goal === n} className={goal === n ? 'chip active' : 'chip'} onClick={() => setGoal(n)}>
                {n} 天
              </button>
            ))}
          </div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={!valid}>
          保存
        </button>
      </form>
    </Modal>
  )
}

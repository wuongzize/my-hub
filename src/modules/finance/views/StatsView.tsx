import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, Empty } from '../../../components/ui'
import { addMonthsToMonth, currentMonth } from '../../../core/dates'
import { formatRM } from '../../../core/money'
import { MonthPicker } from '../components'
import { useCategories, useTransactionsInMonths } from '../hooks'
import { compare, dailyCumulative, monthlyTrend, summarizeMonth } from '../logic'
import { CategoryIcon } from '../categoryIcons'

const rm = (v: unknown) => formatRM(Math.round(Number(v) * 100))

function Delta({ cur, prev, invert }: { cur: number; prev: number; invert?: boolean }) {
  const c = compare(cur, prev)
  if (c.diff === 0) return <span className="muted small">持平</span>
  const good = invert ? c.diff > 0 : c.diff < 0
  return (
    <span className="small" style={{ color: good ? 'var(--success)' : 'var(--danger)' }}>
      {c.diff > 0 ? '▲' : '▼'} {formatRM(Math.abs(c.diff))}
      {c.pct !== null && ` (${Math.round(Math.abs(c.pct) * 100)}%)`}
    </span>
  )
}

export function StatsView() {
  const [month, setMonth] = useState(currentMonth())
  const prev = addMonthsToMonth(month, -1)
  const { data: categories } = useCategories()
  const { data: txs } = useTransactionsInMonths(addMonthsToMonth(month, -5), month)
  const s = summarizeMonth(txs, month)
  const p = summarizeMonth(txs, prev)
  const cat = new Map(categories.map((c) => [c.id, c]))

  const pie = Object.entries(s.expenseByCategory)
    .map(([id, cents]) => ({ id, name: cat.get(id)?.name ?? '未知', value: cents / 100, color: cat.get(id)?.color ?? '#999', icon: cat.get(id)?.icon ?? '' }))
    .sort((a, b) => b.value - a.value)
  const trend = monthlyTrend(txs, month, 6)
  const cur = dailyCumulative(txs, month)
  const last = dailyCumulative(txs, prev)
  const daily = cur.map((d, i) => ({ day: d.day, 本月: d.cents / 100, 上月: last[i] ? last[i].cents / 100 : undefined }))
  const catIds = Array.from(new Set([...Object.keys(s.expenseByCategory), ...Object.keys(p.expenseByCategory)]))

  return (
    <>
      <MonthPicker month={month} onChange={setMonth} />
      <Card title="总额（与上月比较）">
        <div className="stat-grid">
          <div className="stat">
            <div className="label">支出</div>
            <div className="value expense">{formatRM(s.expense)}</div>
            <Delta cur={s.expense} prev={p.expense} />
          </div>
          <div className="stat">
            <div className="label">收入</div>
            <div className="value income">{formatRM(s.income)}</div>
            <Delta cur={s.income} prev={p.income} invert />
          </div>
          <div className="stat">
            <div className="label">结余</div>
            <div className="value">{formatRM(s.net)}</div>
            <Delta cur={s.net} prev={p.net} invert />
          </div>
        </div>
      </Card>
      <Card title="支出类别">
        {pie.length ? (
          <>
            <div className="chart">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius="50%" outerRadius="85%" paddingAngle={2}>
                    {pie.map((d) => (
                      <Cell key={d.id} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={rm} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="list">
              {pie.map((d) => (
                <li key={d.id} className="list-item">
                  <span className="tx-icon" style={{ background: d.color + '26' }}>
                    <CategoryIcon icon={d.icon} color={d.color} />
                  </span>
                  <span className="grow">{d.name}</span>
                  <span className="small muted">{Math.round((d.value * 100 * 100) / s.expense)}%</span>
                  <span className="tx-amount">{rm(d.value)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Empty>这个月没有支出</Empty>
        )}
      </Card>
      <Card title="近 6 个月趋势">
        <div className="chart">
          <ResponsiveContainer>
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} width={48} />
              <Tooltip formatter={rm} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
              <Legend />
              <Bar dataKey="expense" name="支出" fill="var(--expense)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="income" name="收入" fill="var(--income)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="每日累计支出：本月 vs 上月">
        <div className="chart">
          <ResponsiveContainer>
            <LineChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} width={48} />
              <Tooltip formatter={rm} labelFormatter={(d) => `${d} 号`} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
              <Legend />
              <Line type="monotone" dataKey="本月" stroke="var(--primary)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="上月" stroke="var(--muted)" strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="各类别 vs 上月">
        {catIds.length ? (
          <ul className="list">
            {catIds.map((id) => (
              <li key={id} className="list-item">
                <span className="grow row gap" style={{ alignItems: 'center' }}>
                  <CategoryIcon icon={cat.get(id)?.icon} size={18} color={cat.get(id)?.color} /> {cat.get(id)?.name ?? '未知'}
                </span>
                <span className="small muted">上月 {formatRM(p.expenseByCategory[id] ?? 0)}</span>
                <span className="tx-amount">{formatRM(s.expenseByCategory[id] ?? 0)}</span>
                <Delta cur={s.expenseByCategory[id] ?? 0} prev={p.expenseByCategory[id] ?? 0} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">没有数据</p>
        )}
      </Card>
    </>
  )
}

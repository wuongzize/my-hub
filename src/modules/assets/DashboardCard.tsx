import { Link } from 'react-router-dom'
import { Card } from '../../components/ui'
import { currentMonth, monthLabel } from '../../core/dates'
import { formatRM } from '../../core/money'
import { useAccounts, useAssetSettings, useSnapshots } from './hooks'
import { AssetsIcon } from './icons'
import { activeAccounts, changeVsPrevious, computeTotals } from './logic'

export function AssetsDashboardCard() {
  const { data: accounts, loading } = useAccounts()
  const { data: snapshots } = useSnapshots()
  const { data: settings } = useAssetSettings()
  const totals = computeTotals(accounts, settings?.usdMyrE4 ?? null)
  const change = changeVsPrevious(snapshots, currentMonth(), totals.netCents)
  const empty = !loading && activeAccounts(accounts).length === 0
  return (
    <Card title={<><AssetsIcon /> 总资产</>} action={<Link to="/assets">{empty ? '添加 ›' : '更新 ›'}</Link>}>
      {empty ? (
        <p className="small muted" style={{ margin: 0 }}>把银行、股票户口加进来，就能看到总资产</p>
      ) : (
        <>
          <div className="big-number" data-testid="dash-net-worth">
            {formatRM(totals.netCents)}
          </div>
          {change && (
            <div className="small muted">
              比{monthLabel(change.month).slice(5)}{' '}
              <span className={change.diff >= 0 ? 'income' : 'expense'}>
                {change.diff >= 0 ? '+' : '-'}
                {formatRM(Math.abs(change.diff))}
              </span>
            </div>
          )}
        </>
      )}
    </Card>
  )
}

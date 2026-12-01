import { useEffect, useRef } from 'react'
import { useUid } from '../../core/auth'
import { useCollection, useDocument } from '../../core/db'
import { currentMonth } from '../../core/dates'
import { ASSETS_SETTINGS_DOC_ID, COLLECTIONS, type AssetAccount, type AssetSettings, type AssetSnapshot } from '../../schema'
import { saveFx, saveSnapshot } from './actions'
import { FX_URLS, activeAccounts, buildSnapshot, needsFxRefresh, parseFxResponse, sameSnapshot } from './logic'

const C = COLLECTIONS

export const useAccounts = () => useCollection<AssetAccount>(C.assetsAccounts)
export const useSnapshots = () => useCollection<AssetSnapshot>(C.assetsSnapshots)
export const useAssetSettings = () => useDocument<AssetSettings>(C.assetsSettings, ASSETS_SETTINGS_DOC_ID)

/** 依次试几个免费汇率 API，取得 USD→MYR（×10000） */
export async function fetchUsdMyr(): Promise<number | null> {
  for (const url of FX_URLS) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const rate = parseFxResponse(await res.json())
      if (rate) return rate
    } catch {
      // 换下一个
    }
  }
  return null
}

/**
 * 自动模式下，汇率超过 6 小时就重新抓（只在有 USD 账户、在线时）。
 * 失败就继续用旧汇率，不打扰。
 */
export function useAutoFx(settings: { data: AssetSettings | null; loading: boolean; fromCache: boolean }, hasUsd: boolean) {
  const uid = useUid()
  const tried = useRef(false)
  const due = !settings.loading && hasUsd && needsFxRefresh(settings.data)
  useEffect(() => {
    if (!due || tried.current || !navigator.onLine) return
    // 设置文档还只是本地缓存「不存在」时，等服务器确认，避免覆盖其它设备设定的手动汇率
    if (!settings.data && settings.fromCache) return
    tried.current = true
    fetchUsdMyr().then((rate) => {
      if (rate) saveFx(uid, settings.data, { usdMyrE4: rate, fxMode: 'auto' })
    })
  }, [due, uid, settings.data, settings.fromCache])
}

/** 账户余额或汇率变了 → 覆盖本月快照（用来画每月趋势） */
export function useSyncMonthSnapshot(
  accounts: { data: AssetAccount[]; loading: boolean },
  snapshots: { data: AssetSnapshot[]; loading: boolean },
  usdMyrE4: number | null,
) {
  const uid = useUid()
  const month = currentMonth()
  const ready = !accounts.loading && !snapshots.loading && activeAccounts(accounts.data).length > 0
  const next = ready ? buildSnapshot(accounts.data, usdMyrE4, month) : null
  const existing = snapshots.data.find((s) => s.month === month) ?? null
  const changed = next !== null && !sameSnapshot(next, existing)
  const key = next ? JSON.stringify(next) : ''
  useEffect(() => {
    if (!changed || !next) return
    saveSnapshot(uid, existing, next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changed, key, uid])
}

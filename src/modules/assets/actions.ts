import { createDoc, patchDoc, putDoc, removeDoc } from '../../core/db'
import { toast } from '../../core/toast'
import {
  ASSETS_SETTINGS_DOC_ID,
  COLLECTIONS,
  currentVersion,
  type AssetAccount,
  type AssetSettings,
  type AssetSnapshot,
  type NewDoc,
} from '../../schema'

const C = COLLECTIONS

/** 表单编辑的账户字段 */
export type AccountDraft = Pick<AssetAccount, 'name' | 'kind' | 'currency' | 'balanceCents' | 'note'>

const fail = (e: unknown) => {
  console.error(e)
  toast(`保存失败：${(e as Error).message}`, 'error', 5000)
}

export const addAccount = (uid: string, d: AccountDraft, order: number) =>
  createDoc<AssetAccount>(uid, C.assetsAccounts, { ...d, balanceAt: Date.now(), order, archived: false })

export function updateAccount(uid: string, prev: AssetAccount, d: AccountDraft) {
  const patch: Partial<NewDoc<AssetAccount>> = { ...d }
  // 只有余额（或货币）真的改了才更新「更新于」
  if (d.balanceCents !== prev.balanceCents || d.currency !== prev.currency) patch.balanceAt = Date.now()
  patchDoc<AssetAccount>(uid, C.assetsAccounts, prev.id, patch)
}

export const deleteAccount = (uid: string, id: string) => removeDoc(uid, C.assetsAccounts, id)

export function saveFx(uid: string, existing: AssetSettings | null, patch: Pick<AssetSettings, 'usdMyrE4' | 'fxMode'>) {
  const now = Date.now()
  putDoc<AssetSettings>(uid, C.assetsSettings, {
    id: ASSETS_SETTINGS_DOC_ID,
    schemaVersion: currentVersion(C.assetsSettings),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    fxAt: now,
    ...patch,
  }).catch(fail)
}

export function saveSnapshot(uid: string, existing: AssetSnapshot | null, data: Omit<AssetSnapshot, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt'>) {
  const now = Date.now()
  putDoc<AssetSnapshot>(uid, C.assetsSnapshots, {
    id: data.month,
    schemaVersion: currentVersion(C.assetsSnapshots),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    ...data,
  }).catch(fail)
}

import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { currentVersion, migrateDoc, type BaseDoc, type CollectionName, type NewDoc } from '../schema'
import { useUid } from './auth'
import { db } from './firebase'
import { toast } from './toast'

/**
 * Firestore 数据访问层。模块不要直接 import 'firebase/firestore' 去拼路径，
 * 统一用这里的函数，才能保证：路径在 users/{uid}/ 下、有 schemaVersion、读取时自动迁移。
 *
 * ⚠️ 写入函数不 await 服务器确认：离线时 Firestore 的 Promise 要等到联网才 resolve，
 * 但本地缓存会立刻更新（UI 马上看到）。失败时会弹 toast。
 */

function converter<T extends BaseDoc>(name: CollectionName): FirestoreDataConverter<T> {
  return {
    toFirestore(data) {
      const { id: _id, ...rest } = data as T
      return rest as DocumentData
    },
    fromFirestore(snap: QueryDocumentSnapshot) {
      return { ...migrateDoc(name, snap.data()), id: snap.id } as T
    },
  }
}

export function userCollection<T extends BaseDoc>(uid: string, name: CollectionName) {
  return collection(db, 'users', uid, name).withConverter(converter<T>(name))
}

export function userDoc<T extends BaseDoc>(uid: string, name: CollectionName, id: string) {
  return doc(db, 'users', uid, name, id).withConverter(converter<T>(name))
}

/** 生成新的文档 id（离线也可用） */
export function newId(uid: string, name: CollectionName): string {
  return doc(collection(db, 'users', uid, name)).id
}

function reportError(action: string) {
  return (e: unknown) => {
    console.error(action, e)
    toast(`${action}失败：${(e as Error).message}`, 'error', 5000)
  }
}

/** 新建文档，返回 id。可指定 id（例如默认数据用固定 id，避免重复）。 */
export function createDoc<T extends BaseDoc>(uid: string, name: CollectionName, data: NewDoc<T>, id?: string): string {
  const docId = id ?? newId(uid, name)
  const now = Date.now()
  const full = { ...data, id: docId, schemaVersion: currentVersion(name), createdAt: now, updatedAt: now } as T
  setDoc(userDoc<T>(uid, name, docId), full).catch(reportError('保存'))
  return docId
}

/** 一次（原子地）建立多份固定 id 的文档，用于默认数据：本地快照会一次出现全部，不会只看到一半。 */
export function seedDocs<T extends BaseDoc>(uid: string, name: CollectionName, items: (NewDoc<T> & { id: string })[]) {
  const batch = writeBatch(db)
  const now = Date.now()
  for (const { id, ...data } of items) {
    batch.set(userDoc<T>(uid, name, id), { ...data, id, schemaVersion: currentVersion(name), createdAt: now, updatedAt: now } as unknown as T)
  }
  batch.commit().catch(reportError('保存'))
}

/** 整个文档写入（覆盖），用于导入备份、upsert 单例文档。 */
export function putDoc<T extends BaseDoc>(uid: string, name: CollectionName, data: T) {
  return setDoc(userDoc<T>(uid, name, data.id), { ...data, updatedAt: Date.now() })
}

export function patchDoc<T extends BaseDoc>(uid: string, name: CollectionName, id: string, patch: Partial<NewDoc<T>>) {
  updateDoc(doc(db, 'users', uid, name, id), { ...patch, updatedAt: Date.now() } as DocumentData).catch(
    reportError('更新'),
  )
}

/**
 * 把数字栏位原子地加减（Firestore increment）：离线时先在本地生效，
 * 多台设备同时加减也会累加，不会互相覆盖。例：incrementDoc(uid, C.assetsAccounts, id, { balanceCents: -1250 })
 */
export function incrementDoc(uid: string, name: CollectionName, id: string, deltas: Record<string, number>, patch: DocumentData = {}) {
  const inc = Object.fromEntries(Object.entries(deltas).map(([k, v]) => [k, increment(v)]))
  updateDoc(doc(db, 'users', uid, name, id), { ...inc, ...patch, updatedAt: Date.now() }).catch(reportError('更新余额'))
}

export function removeDoc(uid: string, name: CollectionName, id: string) {
  deleteDoc(doc(db, 'users', uid, name, id)).catch(reportError('删除'))
}

export interface CollectionState<T> {
  data: T[]
  loading: boolean
  /** true = 数据来自本地缓存，尚未与服务器确认 */
  fromCache: boolean
  error: Error | null
}

/**
 * 订阅当前用户的某个集合（实时更新，离线可用）。
 * @param depsKey 查询条件变化时必须改变的字符串，例如月份 '2026-12'
 */
export function useCollection<T extends BaseDoc>(
  name: CollectionName,
  constraints: QueryConstraint[] = [],
  depsKey = '',
): CollectionState<T> {
  const uid = useUid()
  const [state, setState] = useState<CollectionState<T>>({ data: [], loading: true, fromCache: true, error: null })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const q = useMemo(() => query(userCollection<T>(uid, name), ...constraints), [uid, name, depsKey])
  useEffect(() => {
    setState((s) => ({ ...s, loading: true }))
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) =>
        setState({
          data: snap.docs.map((d) => d.data()),
          loading: false,
          fromCache: snap.metadata.fromCache,
          error: null,
        }),
      (error) => setState((s) => ({ ...s, loading: false, error })),
    )
  }, [q])
  return state
}

/** 订阅单个文档 */
export function useDocument<T extends BaseDoc>(name: CollectionName, id: string) {
  const uid = useUid()
  const [state, setState] = useState<{ data: T | null; loading: boolean; fromCache: boolean }>({
    data: null,
    loading: true,
    fromCache: true,
  })
  useEffect(
    () =>
      onSnapshot(userDoc<T>(uid, name, id), { includeMetadataChanges: true }, (snap) =>
        setState({ data: snap.exists() ? snap.data() : null, loading: false, fromCache: snap.metadata.fromCache }),
      ),
    [uid, name, id],
  )
  return state
}
